import { Inject, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { pesosToCents } from '../../../shared/money/money';
import { SecretBox } from '../../../shared/security/secret-box';
import {
  DEFAULT_PRODUCT_DESCRIPTION,
  DEFAULT_PRODUCT_KEY,
  DEFAULT_TAX_RATE,
  GLOBAL_CUSTOMER,
  GLOBAL_LEASE_MINUTES,
  GLOBAL_MAX_ITEMS,
  GLOBAL_TEMPORARY_ERROR,
  GLOBAL_TIME_ZONE,
  INVOICE_STATUS_AVAILABLE,
  INVOICE_STATUS_IN_GLOBAL,
  INVOICE_STATUS_IN_GLOBAL_PENDING,
  INVOICING_SECRET_BOX,
  PENDING_RECONCILIATION_NOTE,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type {
  FacturapiInvoice,
  FacturapiInvoicesApi,
} from '../interfaces/facturapi-api.interface';
import {
  buildGlobalInvoiceInput,
  retryDelayMinutes,
} from '../policies/global-invoice.policy';
import { FacturapiClientFactory } from './facturapi-client.factory';
import { FacturapiPlatform } from './facturapi-platform.service';

/** Un negocio que ya puede timbrar: organización, llave del modo actual y CP fiscal. */
export interface ReadyBusiness {
  businessId: number;
  /** Cuándo activó la facturación: las ventas anteriores no entran a la global. */
  activatedAt: Date;
  zip: string;
  product: { description: string; productKey: string; taxRate: number };
  orgKeySealed: string;
}

interface ReadyRow {
  business_id: number;
  activated_at: Date;
  zip: string;
  product_description: string | null;
  product_key: string | null;
  tax_rate: string | null;
  org_key_sealed: string;
}

interface Claimed {
  business_id: number;
  date: string;
  part: number;
  attempts: number;
}

/**
 * Factura global diaria al público en general: las ventas de un día (hora de
 * la Ciudad de México) que nadie facturó, un concepto por venta y sin propina.
 *
 * Primero RESERVA en una transacción corta (las ventas pasan a
 * `in_global_pending` y nace la fila de la global en `pending`), así la
 * factura del cliente y la global nunca se pisan; luego llama a Facturapi
 * fuera de la transacción con una idempotency_key fija por negocio, día y
 * parte. Un 4xx libera las ventas; un fallo temporal deja todo reservado y
 * reintenta con la misma clave y el mismo contenido.
 */
@Injectable()
export class GlobalInvoicingService {
  private readonly logger = new Logger(GlobalInvoicingService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly platform: FacturapiPlatform,
    private readonly factory: FacturapiClientFactory,
    @Inject(INVOICING_SECRET_BOX) private readonly box: SecretBox,
  ) {}

  // --- negocios ----------------------------------------------------------

  /** Los negocios con organización lista para timbrar (todos o uno). */
  async readyBusinesses(businessId?: number): Promise<ReadyBusiness[]> {
    if (!this.platform.available) return [];
    const rows = await this.dataSource.query<ReadyRow[]>(
      `SELECT business_id, created_at AS activated_at, zip, product_description,
              product_key, tax_rate, org_key_sealed
         FROM business_invoicing
        WHERE organization_id IS NOT NULL AND org_key_sealed IS NOT NULL
          AND org_key_mode = $1 AND zip IS NOT NULL
          AND ($2::int IS NULL OR business_id = $2)
        ORDER BY business_id`,
      [this.platform.mode, businessId ?? null],
    );
    return rows.map((row) => ({
      businessId: row.business_id,
      activatedAt: row.activated_at,
      zip: row.zip,
      product: {
        description: row.product_description ?? DEFAULT_PRODUCT_DESCRIPTION,
        productKey: row.product_key ?? DEFAULT_PRODUCT_KEY,
        taxRate:
          row.tax_rate === null ? DEFAULT_TAX_RATE : Number(row.tax_rate),
      },
      orgKeySealed: row.org_key_sealed,
    }));
  }

  async readyBusiness(businessId: number): Promise<ReadyBusiness | null> {
    return (await this.readyBusinesses(businessId))[0] ?? null;
  }

  /** Cliente de facturas con la llave de la organización del negocio. */
  apiFor(business: ReadyBusiness): FacturapiInvoicesApi {
    return this.factory.createInvoices(this.box.open(business.orgKeySealed));
  }

  /** Días (YYYY-MM-DD) entre `from` y `to` con ventas elegibles y sin una global rechazada. */
  async eligibleDays(
    business: ReadyBusiness,
    from: string,
    to: string,
  ): Promise<string[]> {
    const rows = await this.dataSource.query<{ day: string }[]>(
      `SELECT DISTINCT to_char(coalesce(c.global_due_date, (c.paid_at AT TIME ZONE $2)::date), 'YYYY-MM-DD') AS day
         FROM charges c
        WHERE c.business_id = $1 AND c.status = 'paid'
          AND (c.invoice_status IS NULL OR c.invoice_status = $3)
          AND c.paid_at >= $4
          AND coalesce(c.global_due_date, (c.paid_at AT TIME ZONE $2)::date)
              BETWEEN $5::date AND $6::date
          AND NOT EXISTS (
            SELECT 1 FROM invoices i
             WHERE i.business_id = c.business_id AND i.kind = 'global'
               AND i.status = 'failed'
               AND i.period_date = coalesce(c.global_due_date, (c.paid_at AT TIME ZONE $2)::date))
        ORDER BY 1`,
      [
        business.businessId,
        GLOBAL_TIME_ZONE,
        INVOICE_STATUS_AVAILABLE,
        business.activatedAt,
        from,
        to,
      ],
    );
    return rows.map((r) => r.day);
  }

  // --- emisión -----------------------------------------------------------

  /**
   * Reserva y timbra las ventas elegibles de un día. Con `force` (el admin lo
   * pide a mano) también reintenta ya las globales de ese día que esperan.
   */
  async issueDay(
    business: ReadyBusiness,
    date: string,
    now: Date,
    force = false,
  ): Promise<void> {
    const ids = await this.reserveDay(business, date);
    if (force) {
      const waiting = await this.dataSource.query<{ id: number }[]>(
        `SELECT id FROM invoices
          WHERE business_id = $1 AND kind = 'global' AND period_date = $2::date
            AND status = 'pending' AND id <> ALL($3::int[])
          ORDER BY part`,
        [business.businessId, date, ids],
      );
      ids.push(...waiting.map((w) => w.id));
    }
    for (const id of ids) await this.stamp(id, now, force);
  }

  /**
   * Transacción corta: toma las ventas elegibles (hasta 1000 por factura) y
   * crea la fila de cada global en `pending`. Devuelve los ids creados.
   */
  async reserveDay(business: ReadyBusiness, date: string): Promise<number[]> {
    const created: number[] = [];
    for (;;) {
      const batch = await this.dataSource.transaction(async (m) => {
        // Dos reservas del mismo negocio y día se turnan: la parte sale bien.
        await m.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
          `cobrale-global-${business.businessId}-${date}`,
        ]);
        const sales = await m.query<{ id: number; subtotal_cents: number }[]>(
          `WITH picked AS (
             UPDATE charges
                SET invoice_status = $7, invoice_claimed_at = NULL, invoice_error = NULL
              WHERE id IN (
                    SELECT id FROM charges
                     WHERE business_id = $1 AND status = 'paid'
                       AND (invoice_status IS NULL OR invoice_status = $6)
                       AND paid_at >= $3
                       AND coalesce(global_due_date, (paid_at AT TIME ZONE $4)::date) = $2::date
                     ORDER BY paid_at, id
                     LIMIT $5
                       FOR UPDATE)
                AND (invoice_status IS NULL OR invoice_status = $6)
              RETURNING id, amount_cents - tip_cents AS subtotal_cents)
           SELECT id, subtotal_cents FROM picked`,
          [
            business.businessId,
            date,
            business.activatedAt,
            GLOBAL_TIME_ZONE,
            GLOBAL_MAX_ITEMS,
            INVOICE_STATUS_AVAILABLE,
            INVOICE_STATUS_IN_GLOBAL_PENDING,
          ],
        );
        if (sales.length === 0) return null;
        const [{ part }] = await m.query<{ part: number }[]>(
          `SELECT coalesce(max(part), 0) + 1 AS part FROM invoices
            WHERE business_id = $1 AND kind = 'global' AND period_date = $2::date`,
          [business.businessId, date],
        );
        const totalCents = sales.reduce(
          (sum, s) => sum + Number(s.subtotal_cents),
          0,
        );
        const [{ id }] = await m.query<{ id: number }[]>(
          `INSERT INTO invoices (business_id, kind, status, total_cents,
             customer_tax_id, customer_legal_name, period_date, part)
           VALUES ($1, 'global', 'pending', $2, $3, $4, $5::date, $6) RETURNING id`,
          [
            business.businessId,
            totalCents,
            GLOBAL_CUSTOMER.taxId,
            GLOBAL_CUSTOMER.legalName,
            date,
            part,
          ],
        );
        await m.query(
          `INSERT INTO invoice_charges (invoice_id, charge_id)
           SELECT $1, unnest($2::int[])`,
          [id, sales.map((s) => s.id)],
        );
        return { id, count: sales.length };
      });
      if (!batch) break;
      created.push(batch.id);
      if (batch.count < GLOBAL_MAX_ITEMS) break;
    }
    return created;
  }

  /** Las globales de ese negocio listas para (re)intentarse a la hora `now`. */
  async dueIds(now: Date): Promise<number[]> {
    const rows = await this.dataSource.query<{ id: number }[]>(
      `SELECT id FROM invoices
        WHERE kind = 'global' AND status IN ('pending', 'issuing')
          AND (retry_at IS NULL OR retry_at <= $1)
        ORDER BY id`,
      [now],
    );
    return rows.map((r) => r.id);
  }

  /** Timbra una global ya reservada; no hace nada si otro proceso la tiene o aún no toca. */
  async stamp(invoiceId: number, now: Date, force = false): Promise<void> {
    const lease = new Date(now.getTime() + GLOBAL_LEASE_MINUTES * 60_000);
    const [claimed] = await this.dataSource.query<Claimed[]>(
      `WITH c AS (
         UPDATE invoices SET status = 'issuing', attempts = attempts + 1, retry_at = $2
          WHERE id = $1 AND kind = 'global'
            AND ((status = 'pending' AND ($3::boolean OR retry_at IS NULL OR retry_at <= $4))
              OR (status = 'issuing' AND retry_at <= $4))
          RETURNING business_id, period_date, part, attempts)
       SELECT business_id, to_char(period_date, 'YYYY-MM-DD') AS date, part, attempts FROM c`,
      [invoiceId, lease, force, now],
    );
    if (!claimed) return;

    const business = await this.readyBusiness(claimed.business_id);
    if (!business) {
      this.logger.warn(
        `global ${invoiceId}: el negocio ${claimed.business_id} ya no puede timbrar; se reintentará`,
      );
      return this.defer(
        invoiceId,
        claimed.attempts,
        now,
        GLOBAL_TEMPORARY_ERROR,
      );
    }

    const sales = await this.dataSource.query<
      {
        id: number;
        subtotal_cents: number;
        concept: string | null;
        invoice_code: string | null;
      }[]
    >(
      `SELECT c.id, c.amount_cents - c.tip_cents AS subtotal_cents, c.concept, c.invoice_code
         FROM invoice_charges ic JOIN charges c ON c.id = ic.charge_id
        WHERE ic.invoice_id = $1 ORDER BY c.paid_at, c.id`,
      [invoiceId],
    );
    const input = buildGlobalInvoiceInput({
      businessId: business.businessId,
      date: claimed.date,
      part: claimed.part,
      zip: business.zip,
      product: business.product,
      sales: sales.map((s) => ({
        chargeId: s.id,
        subtotalCents: Number(s.subtotal_cents),
        concept: s.concept,
        invoiceCode: s.invoice_code,
      })),
    });

    let api: FacturapiInvoicesApi | undefined;
    try {
      api = this.apiFor(business);
      const stamped = await api.createGlobalInvoice(input);
      await this.save(invoiceId, stamped, business.product.taxRate);
    } catch (error) {
      await this.handleFailure(error, {
        invoiceId,
        businessId: business.businessId,
        attempts: claimed.attempts,
        now,
        externalId: input.externalId,
        taxRate: business.product.taxRate,
        api,
      });
    }
  }

  // --- resultado ---------------------------------------------------------

  private async handleFailure(
    error: unknown,
    ctx: {
      invoiceId: number;
      businessId: number;
      attempts: number;
      now: Date;
      externalId: string;
      taxRate: number;
      api: FacturapiInvoicesApi | undefined;
    },
  ): Promise<void> {
    const { invoiceId, businessId, attempts, now } = ctx;
    if (!(error instanceof FacturapiError)) {
      // Error propio (p. ej. no se pudo guardar): la factura puede existir en
      // Facturapi, así que se reintenta con la misma clave y se concilia.
      this.logger.error(
        `global ${invoiceId} (negocio ${businessId}): falló al guardar o armar: ${(error as Error).name}`,
      );
      return this.defer(invoiceId, attempts, now, GLOBAL_TEMPORARY_ERROR);
    }
    if (error.status === 409 && error.code === 'idempotency_key_in_use')
      return this.reconcile(ctx);
    if (error.isRejection) {
      this.logger.warn(
        `global ${invoiceId} (negocio ${businessId}): Facturapi la rechazó (${error.status})`,
      );
      return this.fail(invoiceId, error.message);
    }
    this.logger.warn(
      `global ${invoiceId} (negocio ${businessId}): Facturapi no pudo timbrar (${error.type} ${error.status ?? ''}); intento ${attempts}`,
    );
    return this.defer(invoiceId, attempts, now, GLOBAL_TEMPORARY_ERROR);
  }

  /** Facturapi dice que la clave ya se usó: busca la factura por external_id y la guarda. */
  private async reconcile(ctx: {
    invoiceId: number;
    businessId: number;
    attempts: number;
    now: Date;
    externalId: string;
    taxRate: number;
    api: FacturapiInvoicesApi | undefined;
  }): Promise<void> {
    const { invoiceId, businessId, attempts, now, externalId, api } = ctx;
    try {
      const found = api ? await api.findInvoiceByExternalId(externalId) : null;
      if (found) {
        this.logger.warn(
          `global ${invoiceId}: factura conciliada con Facturapi`,
        );
        return await this.save(invoiceId, found, ctx.taxRate);
      }
    } catch (error) {
      this.logger.warn(
        `global ${invoiceId} (negocio ${businessId}): no se pudo conciliar (${(error as Error).name})`,
      );
    }
    this.logger.error(
      `global ${invoiceId}: pendiente de conciliar (Facturapi dice que la clave ya se usó y no se encontró)`,
    );
    return this.defer(invoiceId, attempts, now, PENDING_RECONCILIATION_NOTE);
  }

  /** Éxito: la global queda válida y sus ventas "in_global", en una transacción. */
  private async save(
    invoiceId: number,
    stamped: FacturapiInvoice,
    taxRate: number,
  ): Promise<void> {
    await this.dataSource.transaction(async (m) => {
      await m.query(
        `UPDATE invoices
            SET status = 'valid', facturapi_id = $2, uuid = $3, total_cents = $4,
                created_at = $5, error = NULL, retry_at = NULL, tax_rate = $6
          WHERE id = $1`,
        [
          invoiceId,
          stamped.id,
          stamped.uuid,
          pesosToCents(stamped.total),
          stamped.date ? new Date(stamped.date) : new Date(),
          taxRate,
        ],
      );
      await m.query(
        `UPDATE charges SET invoice_status = $2, invoice_claimed_at = NULL, invoice_error = NULL
          WHERE id IN (SELECT charge_id FROM invoice_charges WHERE invoice_id = $1)`,
        [invoiceId, INVOICE_STATUS_IN_GLOBAL],
      );
    });
  }

  /** Fallo temporal: sigue pendiente (ventas reservadas) y se reintenta con espera. */
  private async defer(
    invoiceId: number,
    attempts: number,
    now: Date,
    error: string,
  ): Promise<void> {
    const retryAt = new Date(
      now.getTime() + retryDelayMinutes(attempts) * 60_000,
    );
    await this.dataSource.query(
      `UPDATE invoices SET status = 'pending', retry_at = $2, error = $3
        WHERE id = $1 AND status = 'issuing'`,
      [invoiceId, retryAt, error],
    );
  }

  /** Rechazo definitivo: la global falla y sus ventas vuelven a estar disponibles. */
  private async fail(invoiceId: number, message: string): Promise<void> {
    await this.dataSource.transaction(async (m) => {
      await m.query(
        `UPDATE invoices SET status = 'failed', retry_at = NULL, error = $2
          WHERE id = $1 AND status = 'issuing'`,
        [invoiceId, message.slice(0, 300)],
      );
      await m.query(
        `UPDATE charges SET invoice_status = $2
          WHERE id IN (SELECT charge_id FROM invoice_charges WHERE invoice_id = $1)
            AND invoice_status = $3`,
        [invoiceId, INVOICE_STATUS_AVAILABLE, INVOICE_STATUS_IN_GLOBAL_PENDING],
      );
    });
  }
}
