import {
  ConflictException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { centsToPesos, pesosToCents } from '../../../shared/money/money';
import {
  ALREADY_INVOICED,
  BUSINESS_NOT_READY,
  CREDIT_ABANDON_DAYS,
  CREDITED_RETRY_MINUTES,
  INVOICE_CLAIM_TTL_SECONDS,
  INVOICE_IN_PROGRESS,
  INVOICE_PENDING_RECONCILIATION,
  INVOICE_STATUS_AVAILABLE,
  INVOICE_STATUS_CREDITED,
  INVOICE_STATUS_CREDITING,
  INVOICE_STATUS_IN_GLOBAL,
  INVOICE_STATUS_INVOICED,
  INVOICE_TEMPORARY_ERROR,
  PENDING_RECONCILIATION_NOTE,
  PUBLIC_PAYMENT_FORM,
  PUBLIC_PAYMENT_METHOD,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type {
  FacturapiInvoice,
  FacturapiInvoicesApi,
} from '../interfaces/facturapi-api.interface';
import type { PublicInvoice } from '../interfaces/invoicing.interfaces';
import { AttemptLimiter } from '../policies/attempt-limiter.policy';
import { buildCreditNoteInput } from '../policies/credit-note.policy';
import {
  mexicoDate,
  retryDelayMinutes,
} from '../policies/global-invoice.policy';
import type { CustomerFiscalInput } from '../policies/customer-fiscal.policy';
import {
  GlobalInvoicingService,
  type ReadyBusiness,
} from './global-invoicing.service';

/** La venta que el cliente quiere facturar. */
export interface GlobalSaleRef {
  code: string;
  chargeId: number;
  businessId: number;
}

interface SaleRow {
  charge_id: number;
  code: string;
  amount_cents: number;
  tip_cents: number;
  concept: string | null;
}

interface Sale {
  chargeId: number;
  code: string;
  subtotalCents: number;
  concept: string;
}

/** El resultado de timbrar la factura del cliente (sin lanzar nada). */
type StampResult =
  | { kind: 'done'; invoice: PublicInvoice }
  | { kind: 'rejected'; message: string }
  | { kind: 'temporary' }
  | { kind: 'pending' };

/**
 * Factura del cliente de una venta que YA va en la factura global del día. El
 * SAT pide primero disminuir la global, así que el orden es:
 *
 * 0. Crear/validar al cliente en Facturapi (falla antes de tocar la global si
 *    sus datos no coinciden con el SAT).
 * 1. Nota de crédito (egreso) a público en general contra la global, con
 *    relación 01 y el subtotal de la venta. Reserva `crediting`; al guardarla
 *    queda `credited` y la venta se amarra a esa nota.
 * 2. Factura del cliente con el cliente del paso 0. Al guardarla, `invoiced`.
 *
 * Un POST a Facturapi nunca se reintenta con otra clave: la nota
 * (`cobrale-credit-<id>`) y la factura (`cobrale-invoice-<id>`) llevan su
 * idempotency_key y external_id, y un 409 se concilia buscando por external_id.
 * Si la nota salió y la factura falla de forma temporal, la tarea programada
 * (la de reintentos de cada minuto) la reintenta con el mismo cliente; si el
 * cliente nunca la completa, a los CREDIT_ABANDON_DAYS días la venta vuelve a
 * `available` y entra a la siguiente global normal.
 */
@Injectable()
export class GlobalSaleInvoicingService {
  private readonly logger = new Logger(GlobalSaleInvoicingService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly globals: GlobalInvoicingService,
    private readonly limiter: AttemptLimiter,
  ) {}

  /** Pasos 0, 1 y 2 a petición del cliente. */
  async issue(
    ref: GlobalSaleRef,
    customer: CustomerFiscalInput,
  ): Promise<PublicInvoice> {
    const business = await this.globals.readyBusiness(ref.businessId);
    if (!business) throw new ServiceUnavailableException(BUSINESS_NOT_READY);
    const api = this.globals.apiFor(business);

    const customerId = await this.createCustomer(api, ref, customer);

    const stage = await this.claim(ref.chargeId, customerId, customer.use);
    if (stage === null) {
      const [row] = await this.dataSource.query<{ status: string | null }[]>(
        `SELECT invoice_status AS status FROM charges WHERE id = $1`,
        [ref.chargeId],
      );
      if (row?.status === INVOICE_STATUS_INVOICED)
        throw new ConflictException({
          statusCode: HttpStatus.CONFLICT,
          message: ALREADY_INVOICED,
        });
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        message: INVOICE_IN_PROGRESS,
      });
    }

    const sale = await this.loadSale(ref.chargeId, business);
    if (stage === 'credit') await this.credit(api, business, ref, sale);

    const result = await this.stampInvoice(
      api,
      business,
      ref,
      sale,
      { id: customerId, use: customer.use },
      customer,
    );
    switch (result.kind) {
      case 'done':
        this.limiter.clear(ref.code);
        return result.invoice;
      case 'rejected':
        this.limiter.recordFailure(ref.code);
        throw new UnprocessableEntityException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          message: result.message,
        });
      case 'pending':
        throw new ServiceUnavailableException(INVOICE_PENDING_RECONCILIATION);
      default:
        throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
    }
  }

  /**
   * Tarea programada: reintenta la factura del cliente de las ventas con la
   * nota ya emitida cuyo timbrado falló de forma temporal. Usa el cliente
   * guardado y la misma idempotency_key.
   */
  async retryDue(now: Date = new Date()): Promise<void> {
    const rows = await this.dataSource.query<
      {
        id: number;
        business_id: number;
        code: string;
        customer_id: string;
        use: string;
      }[]
    >(
      `SELECT id, business_id, invoice_code AS code,
              facturapi_customer_id AS customer_id, invoice_use AS use
         FROM charges
        WHERE invoice_status = $1 AND invoice_retry_at IS NOT NULL
          AND invoice_retry_at <= $2
          AND (invoice_claimed_at IS NULL
               OR invoice_claimed_at < now() - make_interval(secs => $3))
          AND facturapi_customer_id IS NOT NULL AND invoice_use IS NOT NULL
        ORDER BY id LIMIT 50`,
      [INVOICE_STATUS_CREDITED, now, INVOICE_CLAIM_TTL_SECONDS],
    );
    for (const row of rows) {
      try {
        await this.retryOne(row);
      } catch (error) {
        this.logger.error(
          `cobro ${row.id}: el reintento de la factura del cliente falló: ${(error as Error).message}`,
        );
      }
    }
  }

  /**
   * Ventas con la nota de crédito emitida hace más de CREDIT_ABANDON_DAYS días
   * y sin factura del cliente: ya no están en ninguna global útil, así que
   * vuelven a `available` y entran a la siguiente global normal. La nota
   * anterior sigue valiendo (disminuyó la global donde estaban).
   */
  async releaseAbandoned(now: Date = new Date()): Promise<number> {
    const rows = await this.dataSource.query<{ id: number }[]>(
      `WITH u AS (
         UPDATE charges c
            SET invoice_status = $1, invoice_claimed_at = NULL, invoice_retry_at = NULL,
                invoice_error = NULL, facturapi_customer_id = NULL, invoice_use = NULL,
                invoice_retry_attempts = 0, global_due_date = $6::date
          WHERE c.invoice_status = $2
            AND (c.invoice_claimed_at IS NULL
                 OR c.invoice_claimed_at < now() - make_interval(secs => $3))
            AND EXISTS (
              SELECT 1 FROM invoices n
               WHERE n.charge_id = c.id AND n.kind = 'credit_note' AND n.status = 'valid'
                 AND n.created_at < $4::timestamptz - make_interval(days => $5))
            AND NOT EXISTS (
              SELECT 1 FROM invoices i
               WHERE i.charge_id = c.id AND i.kind = 'customer' AND i.status = 'valid')
          RETURNING c.id)
       SELECT id FROM u`,
      [
        INVOICE_STATUS_AVAILABLE,
        INVOICE_STATUS_CREDITED,
        INVOICE_CLAIM_TTL_SECONDS,
        now,
        CREDIT_ABANDON_DAYS,
        // Entra a la global del día de la liberación (se emite al día siguiente).
        mexicoDate(now),
      ],
    );
    if (rows.length > 0)
      this.logger.warn(
        `${rows.length} venta(s) con nota de crédito sin factura del cliente volvieron a la siguiente global`,
      );
    return rows.length;
  }

  // --- paso 0: el cliente ------------------------------------------------

  /** Crea el cliente en Facturapi (valida contra el SAT). 422 con su mensaje si lo rechaza. */
  private async createCustomer(
    api: FacturapiInvoicesApi,
    ref: GlobalSaleRef,
    customer: CustomerFiscalInput,
  ): Promise<string> {
    try {
      const { id } = await api.createCustomer({
        legalName: customer.legalName,
        taxId: customer.taxId,
        taxSystem: customer.taxSystem,
        zip: customer.zip,
        email: customer.email,
      });
      return id;
    } catch (error) {
      if (error instanceof FacturapiError && error.isRejection) {
        this.limiter.recordFailure(ref.code);
        throw new UnprocessableEntityException({
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          message: error.message,
        });
      }
      this.logger.warn(
        `cobro ${ref.chargeId}: no se pudo crear el cliente en Facturapi (${describe(error)})`,
      );
      throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
    }
  }

  // --- reservas ----------------------------------------------------------

  /**
   * Reserva corta, sin lock durante las llamadas HTTP. Devuelve la etapa que
   * toca: `credit` (en la global, o una reserva de nota vieja) o `invoice`
   * (nota ya emitida); null si otra petición la tiene o ya terminó.
   */
  private async claim(
    chargeId: number,
    customerId: string,
    use: string,
  ): Promise<'credit' | 'invoice' | null> {
    const credit = await this.dataSource.query<{ id: number }[]>(
      `WITH u AS (
         UPDATE charges
            SET invoice_status = $2, invoice_claimed_at = now(), invoice_retry_at = NULL,
                invoice_error = NULL, facturapi_customer_id = $3, invoice_use = $4
          WHERE id = $1
            AND (invoice_status = $5
                 OR (invoice_status = $2
                     AND invoice_claimed_at < now() - make_interval(secs => $6)))
          RETURNING id)
       SELECT id FROM u`,
      [
        chargeId,
        INVOICE_STATUS_CREDITING,
        customerId,
        use,
        INVOICE_STATUS_IN_GLOBAL,
        INVOICE_CLAIM_TTL_SECONDS,
      ],
    );
    if (credit.length > 0) return 'credit';

    const invoice = await this.dataSource.query<{ id: number }[]>(
      `WITH u AS (
         UPDATE charges
            SET invoice_claimed_at = now(), invoice_retry_at = NULL, invoice_error = NULL,
                facturapi_customer_id = $2, invoice_use = $3
          WHERE id = $1 AND invoice_status = $4
            AND (invoice_claimed_at IS NULL
                 OR invoice_claimed_at < now() - make_interval(secs => $5))
          RETURNING id)
       SELECT id FROM u`,
      [
        chargeId,
        customerId,
        use,
        INVOICE_STATUS_CREDITED,
        INVOICE_CLAIM_TTL_SECONDS,
      ],
    );
    return invoice.length > 0 ? 'invoice' : null;
  }

  /** Reserva de la factura del cliente para la tarea programada (conserva cliente y uso). */
  private async claimForRetry(chargeId: number): Promise<boolean> {
    const rows = await this.dataSource.query<{ id: number }[]>(
      `WITH u AS (
         UPDATE charges
            SET invoice_claimed_at = now(), invoice_retry_at = NULL
          WHERE id = $1 AND invoice_status = $2
            AND (invoice_claimed_at IS NULL
                 OR invoice_claimed_at < now() - make_interval(secs => $3))
          RETURNING id)
       SELECT id FROM u`,
      [chargeId, INVOICE_STATUS_CREDITED, INVOICE_CLAIM_TTL_SECONDS],
    );
    return rows.length > 0;
  }

  /** La nota no salió: la venta vuelve a estar en la global. */
  private async releaseCredit(chargeId: number): Promise<void> {
    await this.dataSource.query(
      `UPDATE charges
          SET invoice_status = $2, invoice_claimed_at = NULL,
              facturapi_customer_id = NULL, invoice_use = NULL
        WHERE id = $1 AND invoice_status = $3`,
      [chargeId, INVOICE_STATUS_IN_GLOBAL, INVOICE_STATUS_CREDITING],
    );
  }

  // --- datos -------------------------------------------------------------

  private async loadSale(
    chargeId: number,
    business: ReadyBusiness,
  ): Promise<Sale> {
    const [row] = await this.dataSource.query<SaleRow[]>(
      `SELECT id AS charge_id, invoice_code AS code, amount_cents, tip_cents, concept
         FROM charges WHERE id = $1`,
      [chargeId],
    );
    return {
      chargeId: row.charge_id,
      code: row.code,
      subtotalCents: row.amount_cents - row.tip_cents,
      concept: row.concept ?? business.product.description,
    };
  }

  // --- paso 1: la nota de crédito ----------------------------------------

  /** Emite y guarda la nota (o recupera la ya guardada) y deja la venta en `credited`. */
  private async credit(
    api: FacturapiInvoicesApi,
    business: ReadyBusiness,
    ref: GlobalSaleRef,
    sale: Sale,
  ): Promise<void> {
    const [global] = await this.dataSource.query<
      { id: number; uuid: string; tax_rate: string | null }[]
    >(
      `SELECT i.id, i.uuid, i.tax_rate
         FROM invoice_charges ic
         JOIN invoices i ON i.id = ic.invoice_id AND i.kind = 'global' AND i.status = 'valid'
        WHERE ic.charge_id = $1 AND i.uuid IS NOT NULL
        ORDER BY i.id DESC LIMIT 1`,
      [sale.chargeId],
    );
    if (!global) {
      this.logger.error(
        `cobro ${sale.chargeId}: está en la global pero no se encontró su factura global`,
      );
      await this.releaseCredit(sale.chargeId);
      throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
    }

    const notes = await this.dataSource.query<
      { related_invoice_id: number | null }[]
    >(
      `SELECT related_invoice_id FROM invoices
        WHERE charge_id = $1 AND kind = 'credit_note' AND status = 'valid'`,
      [sale.chargeId],
    );
    if (notes.some((n) => n.related_invoice_id === global.id)) {
      // Ya estaba guardada (se cayó antes de marcar la venta): no se emite otra.
      await this.markCredited(this.dataSource, sale.chargeId);
      return;
    }

    const input = buildCreditNoteInput({
      chargeId: sale.chargeId,
      code: sale.code,
      subtotalCents: sale.subtotalCents,
      // La tasa con la que se timbró la global (si no se guardó, la actual).
      taxRate:
        global.tax_rate === null
          ? business.product.taxRate
          : Number(global.tax_rate),
      globalUuid: global.uuid,
      zip: business.zip,
      priorNotes: notes.length,
    });

    let stamped: FacturapiInvoice;
    try {
      stamped = await api.createCreditNote(input);
    } catch (error) {
      stamped = await this.handleCreditFailure(
        error,
        api,
        ref,
        sale.chargeId,
        input.externalId,
      );
    }
    await this.saveCreditNote(sale, global.id, stamped, business.businessId);
  }

  /** Devuelve la nota conciliada si Facturapi ya la tenía; si no, deja la venta como estaba y lanza. */
  private async handleCreditFailure(
    error: unknown,
    api: FacturapiInvoicesApi,
    ref: GlobalSaleRef,
    chargeId: number,
    externalId: string,
  ): Promise<FacturapiInvoice> {
    if (
      error instanceof FacturapiError &&
      error.status === 409 &&
      error.code === 'idempotency_key_in_use'
    ) {
      let found: FacturapiInvoice | null = null;
      try {
        found = await api.findInvoiceByExternalId(externalId);
      } catch (cause) {
        this.logger.warn(
          `cobro ${chargeId}: no se pudo conciliar la nota (${describe(cause)})`,
        );
      }
      if (found) {
        this.logger.warn(`cobro ${chargeId}: nota conciliada con Facturapi`);
        return found;
      }
      await this.dataSource.query(
        `UPDATE charges SET invoice_error = $2 WHERE id = $1`,
        [chargeId, PENDING_RECONCILIATION_NOTE],
      );
      this.logger.error(
        `cobro ${chargeId}: nota pendiente de conciliar (Facturapi dice que la clave ya se usó y no se encontró)`,
      );
      throw new ServiceUnavailableException(INVOICE_PENDING_RECONCILIATION);
    }

    // Cualquier otro fallo: la venta vuelve a la global. Si la nota sí se
    // timbró (timeout), el siguiente intento la concilia por su clave.
    await this.releaseCredit(chargeId);
    if (error instanceof FacturapiError && error.isRejection) {
      this.limiter.recordFailure(ref.code);
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        message: error.message,
      });
    }
    this.logger.warn(
      `cobro ${chargeId}: Facturapi no pudo emitir la nota (${describe(error)})`,
    );
    throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
  }

  /** Guarda la nota y marca la venta `credited` en una transacción. */
  private async saveCreditNote(
    sale: Sale,
    globalId: number,
    stamped: FacturapiInvoice,
    businessId: number,
  ): Promise<void> {
    try {
      await this.dataSource.transaction(async (m) => {
        const [{ id }] = await m.query<{ id: number }[]>(
          `INSERT INTO invoices (business_id, charge_id, kind, related_invoice_id, facturapi_id,
             uuid, total_cents, customer_tax_id, customer_legal_name, status, created_at)
           VALUES ($1, $2, 'credit_note', $3, $4, $5, $6, 'XAXX010101000', 'PUBLICO EN GENERAL', 'valid', $7)
           RETURNING id`,
          [
            businessId,
            sale.chargeId,
            globalId,
            stamped.id,
            stamped.uuid,
            pesosToCents(stamped.total),
            stamped.date ? new Date(stamped.date) : new Date(),
          ],
        );
        await m.query(
          `INSERT INTO invoice_charges (invoice_id, charge_id) VALUES ($1, $2)`,
          [id, sale.chargeId],
        );
        await this.markCredited(m, sale.chargeId);
      });
    } catch {
      // La nota ya existe en Facturapi: la venta sigue "crediting" y el siguiente intento la concilia.
      this.logger.error(
        `cobro ${sale.chargeId}: nota emitida (${stamped.id}) pero no se pudo guardar`,
      );
      throw new ServiceUnavailableException(INVOICE_PENDING_RECONCILIATION);
    }
  }

  /**
   * Con la nota ya guardada la venta queda `credited`. La reserva sigue puesta
   * (la factura se timbra enseguida); si el proceso se cae, la tarea la
   * retoma cuando vence.
   */
  private async markCredited(
    runner: Pick<DataSource, 'query'>,
    chargeId: number,
  ): Promise<void> {
    await runner.query(
      `UPDATE charges
          SET invoice_status = $2, invoice_claimed_at = now(),
              invoice_retry_at = now() + make_interval(secs => $3), invoice_error = NULL
        WHERE id = $1`,
      [chargeId, INVOICE_STATUS_CREDITED, INVOICE_CLAIM_TTL_SECONDS],
    );
  }

  // --- paso 2: la factura del cliente ------------------------------------

  private async stampInvoice(
    api: FacturapiInvoicesApi,
    business: ReadyBusiness,
    ref: GlobalSaleRef,
    sale: Sale,
    customer: { id: string; use: string },
    fiscal?: CustomerFiscalInput,
  ): Promise<StampResult> {
    const externalId = `cobrale-invoice-${sale.chargeId}`;
    let stamped: FacturapiInvoice;
    try {
      stamped = await api.createInvoice({
        customer: { id: customer.id },
        use: customer.use,
        paymentForm: PUBLIC_PAYMENT_FORM,
        paymentMethod: PUBLIC_PAYMENT_METHOD,
        item: {
          description: sale.concept,
          productKey: business.product.productKey,
          price: centsToPesos(sale.subtotalCents),
          taxRate: business.product.taxRate,
        },
        idempotencyKey: externalId,
        externalId,
      });
    } catch (error) {
      if (
        error instanceof FacturapiError &&
        error.status === 409 &&
        error.code === 'idempotency_key_in_use'
      ) {
        let found: FacturapiInvoice | null = null;
        try {
          found = await api.findInvoiceByExternalId(externalId);
        } catch (cause) {
          this.logger.warn(
            `cobro ${sale.chargeId}: no se pudo conciliar la factura (${describe(cause)})`,
          );
        }
        if (!found) {
          await this.scheduleRetry(
            sale.chargeId,
            PENDING_RECONCILIATION_NOTE,
            true,
          );
          return { kind: 'pending' };
        }
        this.logger.warn(
          `cobro ${sale.chargeId}: factura conciliada con Facturapi`,
        );
        return this.finish(api, ref, sale, found, fiscal);
      }
      if (error instanceof FacturapiError && error.isRejection) {
        await this.dataSource.query(
          `UPDATE charges
              SET invoice_claimed_at = NULL, invoice_retry_at = NULL, invoice_error = $2
            WHERE id = $1 AND invoice_status = $3`,
          [sale.chargeId, error.message.slice(0, 300), INVOICE_STATUS_CREDITED],
        );
        this.logger.warn(
          `cobro ${sale.chargeId}: Facturapi rechazó la factura del cliente (${error.status})`,
        );
        return { kind: 'rejected', message: error.message };
      }
      this.logger.warn(
        `cobro ${sale.chargeId}: Facturapi no pudo timbrar la factura del cliente (${describe(error)})`,
      );
      await this.scheduleRetry(sale.chargeId, INVOICE_TEMPORARY_ERROR);
      return { kind: 'temporary' };
    }
    return this.finish(api, ref, sale, stamped, fiscal);
  }

  /** Guarda la factura timbrada, marca `invoiced` y manda el correo. */
  private async finish(
    api: FacturapiInvoicesApi,
    ref: GlobalSaleRef,
    sale: Sale,
    stamped: FacturapiInvoice,
    fiscal?: CustomerFiscalInput,
  ): Promise<StampResult> {
    const issuedAt = stamped.date ? new Date(stamped.date) : new Date();
    const totalCents = pesosToCents(stamped.total);
    try {
      await this.dataSource.transaction(async (m) => {
        await m.query(
          `INSERT INTO invoices (business_id, charge_id, kind, facturapi_id, uuid,
             total_cents, customer_tax_id, customer_legal_name, status, created_at)
           VALUES ($1, $2, 'customer', $3, $4, $5, $6, $7, 'valid', $8)`,
          [
            ref.businessId,
            sale.chargeId,
            stamped.id,
            stamped.uuid,
            totalCents,
            fiscal?.taxId ?? null,
            fiscal?.legalName ?? null,
            issuedAt,
          ],
        );
        await m.query(
          `UPDATE charges
              SET invoice_status = $2, invoice_claimed_at = NULL, invoice_retry_at = NULL,
                  invoice_error = NULL, invoice_retry_attempts = 0
            WHERE id = $1`,
          [sale.chargeId, INVOICE_STATUS_INVOICED],
        );
      });
    } catch {
      // La factura ya existe en Facturapi: el siguiente intento la concilia.
      this.logger.error(
        `cobro ${sale.chargeId}: factura timbrada (${stamped.id}) pero no se pudo guardar`,
      );
      await this.scheduleRetry(sale.chargeId, INVOICE_TEMPORARY_ERROR);
      return { kind: 'temporary' };
    }
    try {
      // Sin correo explícito (reintento de la tarea), Facturapi usa el del cliente.
      await api.sendInvoiceEmail(stamped.id, fiscal?.email);
    } catch (error) {
      this.logger.warn(
        `cobro ${sale.chargeId}: no se pudo enviar el correo de la factura (${describe(error)})`,
      );
    }
    return {
      kind: 'done',
      invoice: {
        uuid: stamped.uuid,
        total: centsToPesos(totalCents),
        issuedAt: issuedAt.toISOString(),
        pdfUrl: `/public/invoicing/${ref.code}/pdf`,
        xmlUrl: `/public/invoicing/${ref.code}/xml`,
      },
    };
  }

  /** Falla temporal: suelta la reserva y la tarea reintenta en un minuto. */
  private async scheduleRetry(
    chargeId: number,
    error: string,
    backoff = false,
  ): Promise<void> {
    let minutes = CREDITED_RETRY_MINUTES;
    let attempts = 0;
    if (backoff) {
      // Pendiente de conciliar: espera creciente (1, 5, 15, 60 min y luego cada hora).
      const [row] = await this.dataSource.query<{ attempts: number }[]>(
        `SELECT invoice_retry_attempts AS attempts FROM charges WHERE id = $1`,
        [chargeId],
      );
      attempts = (row?.attempts ?? 0) + 1;
      minutes = retryDelayMinutes(attempts);
      this.logger.error(
        `cobro ${chargeId}: factura pendiente de conciliar, intento ${attempts}; se reintenta en ${minutes} min`,
      );
    }
    await this.dataSource.query(
      `UPDATE charges
          SET invoice_claimed_at = NULL, invoice_error = $2,
              invoice_retry_at = now() + make_interval(mins => $4),
              invoice_retry_attempts = CASE WHEN $5::boolean THEN $6::int ELSE invoice_retry_attempts END
        WHERE id = $1 AND invoice_status = $3`,
      [chargeId, error, INVOICE_STATUS_CREDITED, minutes, backoff, attempts],
    );
  }

  private async retryOne(row: {
    id: number;
    business_id: number;
    code: string;
    customer_id: string;
    use: string;
  }): Promise<void> {
    const business = await this.globals.readyBusiness(row.business_id);
    if (!business) {
      this.logger.warn(
        `cobro ${row.id}: el negocio ${row.business_id} ya no puede timbrar; se reintentará`,
      );
      return;
    }
    if (!(await this.claimForRetry(row.id))) return;
    const sale = await this.loadSale(row.id, business);
    const result = await this.stampInvoice(
      this.globals.apiFor(business),
      business,
      { code: row.code, chargeId: row.id, businessId: row.business_id },
      sale,
      { id: row.customer_id, use: row.use },
    );
    if (result.kind === 'done')
      this.logger.log(
        `cobro ${row.id}: factura del cliente timbrada al reintentar`,
      );
  }
}

function describe(error: unknown): string {
  return error instanceof FacturapiError
    ? `${error.type} ${error.status ?? ''}`.trim()
    : (error as Error).name;
}
