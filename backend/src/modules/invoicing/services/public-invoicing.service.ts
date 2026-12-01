import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { centsToPesos, pesosToCents } from '../../../shared/money/money';
import { SecretBox } from '../../../shared/security/secret-box';
import { Charge } from '../../charges/entities/charge.entity';
import {
  ALREADY_INVOICED,
  BUSINESS_NOT_READY,
  DEFAULT_PRODUCT_DESCRIPTION,
  DEFAULT_PRODUCT_KEY,
  DEFAULT_TAX_RATE,
  GLOBAL_CLOSING,
  INVOICE_CLAIM_TTL_SECONDS,
  INVOICE_IN_PROGRESS,
  INVOICE_PENDING_RECONCILIATION,
  INVOICE_STATUS_AVAILABLE,
  INVOICE_STATUS_CREDITED,
  INVOICE_STATUS_CREDITING,
  INVOICE_STATUS_IN_GLOBAL,
  INVOICE_STATUS_IN_GLOBAL_PENDING,
  INVOICE_STATUS_INVOICED,
  INVOICE_STATUS_INVOICING,
  INVOICE_TEMPORARY_ERROR,
  INVOICE_WINDOW_EXPIRED,
  INVOICING_SECRET_BOX,
  PENDING_RECONCILIATION_NOTE,
  PUBLIC_PAYMENT_FORM,
  PUBLIC_PAYMENT_METHOD,
  PURCHASE_NOT_FOUND,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type { CustomerFiscalInput } from '../policies/customer-fiscal.policy';
import type {
  FacturapiInvoice,
  FacturapiInvoicesApi,
  InvoiceFile,
} from '../interfaces/facturapi-api.interface';
import type {
  InvoicingCatalogs,
  PublicInvoice,
  PublicPurchase,
} from '../interfaces/invoicing.interfaces';
import { AttemptLimiter } from '../policies/attempt-limiter.policy';
import { validateCustomerFiscal } from '../policies/customer-fiscal.policy';
import { portalInvoiceStatus } from '../policies/invoice-status.policy';
import { isWithinInvoiceWindow } from '../policies/invoice-window.policy';
import { normalizeInvoiceCode } from '../policies/invoice-code.policy';
import {
  INVOICE_USE_CATALOG,
  TAX_SYSTEM_CATALOG,
} from '../policies/sat-catalogs.policy';
import { FacturapiClientFactory } from './facturapi-client.factory';
import { FacturapiPlatform } from './facturapi-platform.service';
import { GlobalSaleInvoicingService } from './global-sale-invoicing.service';

interface PurchaseRow {
  charge_id: number;
  business_id: number;
  business_name: string;
  amount_cents: number;
  tip_cents: number;
  concept: string | null;
  paid_at: Date;
  invoice_status: string;
  product_description: string | null;
  product_key: string | null;
  tax_rate: string | null;
  has_key: boolean;
  org_key_mode: string | null;
  invoice_uuid: string | null;
  invoice_facturapi_id: string | null;
  invoice_total_cents: number | null;
  invoice_created_at: Date | null;
}

interface Purchase {
  code: string;
  row: PurchaseRow;
  subtotalCents: number;
  concept: string;
}

/**
 * Facturación para el cliente final (portal externo, sin sesión): consulta su
 * compra por código y timbra su factura con la llave de la organización del
 * negocio. Nunca devuelve datos personales y nunca registra en logs el RFC, el
 * nombre ni el correo del cliente.
 */
@Injectable()
export class PublicInvoicingService {
  private readonly logger = new Logger(PublicInvoicingService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly platform: FacturapiPlatform,
    private readonly factory: FacturapiClientFactory,
    private readonly limiter: AttemptLimiter,
    private readonly globalSales: GlobalSaleInvoicingService,
    @Inject(INVOICING_SECRET_BOX) private readonly box: SecretBox,
  ) {}

  catalogs(): InvoicingCatalogs {
    return {
      taxSystems: TAX_SYSTEM_CATALOG.map((t) => ({ ...t })),
      uses: INVOICE_USE_CATALOG.map((u) => ({
        ...u,
        taxSystems: [...u.taxSystems],
      })),
    };
  }

  async purchase(rawCode: string): Promise<{ purchase: PublicPurchase }> {
    const purchase = await this.findOrFail(rawCode);
    const invoice = this.invoiceOf(purchase);
    return {
      purchase: {
        code: purchase.code,
        business: { name: purchase.row.business_name },
        date: purchase.row.paid_at.toISOString(),
        concept: purchase.concept,
        subtotal: centsToPesos(purchase.subtotalCents),
        status: portalInvoiceStatus(
          purchase.row.invoice_status,
          purchase.row.paid_at,
          new Date(),
        ),
        invoice,
      },
    };
  }

  /** Timbra la factura del cliente. */
  async issue(
    rawCode: string,
    body: Partial<Record<keyof CustomerFiscalInput, unknown>>,
  ): Promise<{ invoice: PublicInvoice }> {
    const code = normalizeInvoiceCode(rawCode);
    if (code === null) throw new NotFoundException(PURCHASE_NOT_FOUND);
    if (this.limiter.isBlocked(code)) throw this.tooManyAttempts();

    const purchase = await this.findOrFail(rawCode);
    const already = this.invoiceOf(purchase);
    if (already) throw this.alreadyInvoiced(already);
    this.assertGlobalSaleOpen(purchase);

    const checked = validateCustomerFiscal(body);
    if (!checked.ok) {
      this.limiter.recordFailure(code);
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        message: checked.issue.message,
        field: checked.issue.field,
      });
    }
    const customer = checked.value;

    if (!this.isReady(purchase.row))
      throw new ServiceUnavailableException(BUSINESS_NOT_READY);

    // La venta ya va en la global: nota de crédito y luego la factura del cliente.
    if (isGlobalFlow(purchase.row.invoice_status))
      return {
        invoice: await this.globalSales.issue(
          {
            code,
            chargeId: purchase.row.charge_id,
            businessId: purchase.row.business_id,
          },
          customer,
        ),
      };

    if (!(await this.claim(purchase.row.charge_id))) {
      const current = await this.findOrFail(rawCode);
      const invoice = this.invoiceOf(current);
      if (invoice) throw this.alreadyInvoiced(invoice);
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        message: INVOICE_IN_PROGRESS,
      });
    }

    const chargeId = purchase.row.charge_id;
    const idempotencyKey = `cobrale-invoice-${chargeId}`;
    let api: FacturapiInvoicesApi;
    let stamped: FacturapiInvoice;
    try {
      api = await this.orgApi(purchase.row.business_id);
      stamped = await api.createInvoice({
        customer: {
          legalName: customer.legalName,
          taxId: customer.taxId,
          taxSystem: customer.taxSystem,
          zip: customer.zip,
          email: customer.email,
        },
        use: customer.use,
        paymentForm: PUBLIC_PAYMENT_FORM,
        paymentMethod: PUBLIC_PAYMENT_METHOD,
        item: {
          description: purchase.concept,
          productKey: purchase.row.product_key ?? DEFAULT_PRODUCT_KEY,
          price: centsToPesos(purchase.subtotalCents),
          taxRate:
            purchase.row.tax_rate === null
              ? DEFAULT_TAX_RATE
              : Number(purchase.row.tax_rate),
        },
        idempotencyKey,
        externalId: idempotencyKey,
      });
    } catch (error) {
      return this.handleStampFailure(
        error,
        { code, chargeId, businessId: purchase.row.business_id },
        customer,
        idempotencyKey,
      );
    }

    const invoice = await this.save(purchase, stamped, customer);
    await this.sendEmail(api, stamped.id, customer.email, chargeId);
    this.limiter.clear(code);
    return { invoice };
  }

  /** El PDF o XML de una compra ya facturada. */
  async download(
    rawCode: string,
    format: 'pdf' | 'xml',
  ): Promise<InvoiceFile & { filename: string }> {
    const purchase = await this.findOrFail(rawCode);
    const { invoice_uuid: uuid, invoice_facturapi_id: facturapiId } =
      purchase.row;
    if (!uuid || !facturapiId) throw new NotFoundException(PURCHASE_NOT_FOUND);
    try {
      const api = await this.orgApi(purchase.row.business_id);
      const file = await api.downloadInvoice(facturapiId, format);
      return { ...file, filename: `factura-${uuid}.${format}` };
    } catch (error) {
      if (error instanceof FacturapiError)
        this.logger.warn(
          `cobro ${purchase.row.charge_id}: no se pudo descargar la factura (${error.type} ${error.status ?? ''})`,
        );
      else this.logger.error(`cobro ${purchase.row.charge_id}: descarga falló`);
      throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
    }
  }

  // --- errores de Facturapi ---------------------------------------------

  private async handleStampFailure(
    error: unknown,
    ids: { code: string; chargeId: number; businessId: number },
    customer: CustomerFiscalInput,
    externalId: string,
  ): Promise<{ invoice: PublicInvoice }> {
    const { code, chargeId, businessId } = ids;
    if (
      error instanceof FacturapiError &&
      error.status === 409 &&
      error.code === 'idempotency_key_in_use'
    )
      return this.reconcile(ids, customer, externalId);

    await this.release(chargeId);
    if (error instanceof FacturapiError && error.isRejection) {
      this.limiter.recordFailure(code);
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        message: error.message,
      });
    }
    // Red, tiempo agotado, 5xx o llave rechazada: el detalle solo va al log.
    this.logger.warn(
      error instanceof FacturapiError
        ? `cobro ${chargeId} (negocio ${businessId}): Facturapi no pudo timbrar (${error.type} ${error.status ?? ''})`
        : `cobro ${chargeId} (negocio ${businessId}): falló antes de timbrar: ${(error as Error).name}`,
    );
    throw new ServiceUnavailableException(INVOICE_TEMPORARY_ERROR);
  }

  /**
   * Facturapi dice que la idempotency_key ya se usó (una petición anterior
   * llegó a timbrar y no supimos): busca esa factura por su external_id y la
   * guarda. Si no la encuentra, deja la compra "facturando" para revisarla.
   */
  private async reconcile(
    ids: { code: string; chargeId: number; businessId: number },
    customer: CustomerFiscalInput,
    externalId: string,
  ): Promise<{ invoice: PublicInvoice }> {
    const { chargeId, businessId } = ids;
    let found: FacturapiInvoice | null = null;
    let api: FacturapiInvoicesApi | null = null;
    try {
      api = await this.orgApi(businessId);
      found = await api.findInvoiceByExternalId(externalId);
    } catch (error) {
      this.logger.warn(
        `cobro ${chargeId}: no se pudo conciliar (${error instanceof FacturapiError ? `${error.type} ${error.status ?? ''}` : (error as Error).name})`,
      );
    }

    if (found && api) {
      this.logger.warn(`cobro ${chargeId}: factura conciliada con Facturapi`);
      const purchase = await this.findOrFail(ids.code);
      const invoice = await this.save(purchase, found, customer);
      await this.sendEmail(api, found.id, customer.email, chargeId);
      this.limiter.clear(ids.code);
      return { invoice };
    }

    await this.dataSource
      .getRepository(Charge)
      .update({ id: chargeId }, { invoiceError: PENDING_RECONCILIATION_NOTE });
    this.logger.error(
      `cobro ${chargeId}: factura pendiente de conciliar (Facturapi dice que la clave ya se usó y no se encontró)`,
    );
    throw new ServiceUnavailableException(INVOICE_PENDING_RECONCILIATION);
  }

  // --- datos -------------------------------------------------------------

  /** Una compra pagada con código; 404 genérico si no existe o no aplica. */
  private async findOrFail(rawCode: string): Promise<Purchase> {
    const code = normalizeInvoiceCode(rawCode);
    if (code === null) throw new NotFoundException(PURCHASE_NOT_FOUND);
    const [row] = await this.dataSource.query<PurchaseRow[]>(
      `SELECT c.id AS charge_id, c.business_id, b.name AS business_name,
              c.amount_cents, c.tip_cents, c.concept, c.paid_at, c.invoice_status,
              bi.product_description, bi.product_key, bi.tax_rate,
              (bi.org_key_sealed IS NOT NULL AND bi.organization_id IS NOT NULL) AS has_key,
              bi.org_key_mode,
              i.uuid AS invoice_uuid, i.facturapi_id AS invoice_facturapi_id,
              i.total_cents AS invoice_total_cents, i.created_at AS invoice_created_at
         FROM charges c
         JOIN businesses b ON b.id = c.business_id
         LEFT JOIN business_invoicing bi ON bi.business_id = c.business_id
         LEFT JOIN invoices i ON i.charge_id = c.id AND i.kind = 'customer' AND i.status = 'valid'
        WHERE c.invoice_code = $1 AND c.status = 'paid'
          AND c.invoice_status IN ($2, $3, $4, $5, $6, $7, $8)`,
      [
        code,
        INVOICE_STATUS_AVAILABLE,
        INVOICE_STATUS_INVOICING,
        INVOICE_STATUS_INVOICED,
        INVOICE_STATUS_IN_GLOBAL_PENDING,
        INVOICE_STATUS_IN_GLOBAL,
        INVOICE_STATUS_CREDITING,
        INVOICE_STATUS_CREDITED,
      ],
    );
    if (!row) throw new NotFoundException(PURCHASE_NOT_FOUND);
    return {
      code,
      row,
      subtotalCents: row.amount_cents - row.tip_cents,
      concept:
        row.concept ?? row.product_description ?? DEFAULT_PRODUCT_DESCRIPTION,
    };
  }

  private invoiceOf(purchase: Purchase): PublicInvoice | null {
    const { invoice_uuid: uuid, invoice_total_cents: total } = purchase.row;
    if (!uuid || total === null) return null;
    return toPublicInvoice(
      purchase.code,
      uuid,
      total,
      purchase.row.invoice_created_at ?? new Date(),
    );
  }

  /** El negocio tiene organización y la llave del modo con el que se timbra ahora. */
  private isReady(row: PurchaseRow): boolean {
    return (
      this.platform.available &&
      row.has_key &&
      row.org_key_mode === this.platform.mode
    );
  }

  private async orgApi(businessId: number): Promise<FacturapiInvoicesApi> {
    const [row] = await this.dataSource.query<{ org_key_sealed: string }[]>(
      `SELECT org_key_sealed FROM business_invoicing WHERE business_id = $1`,
      [businessId],
    );
    return this.factory.createInvoices(this.box.open(row.org_key_sealed));
  }

  /** Reserva corta: sin lock durante la llamada HTTP. true si quedó reservada. */
  private async claim(chargeId: number): Promise<boolean> {
    const result = await this.dataSource
      .createQueryBuilder()
      .update(Charge)
      .set({
        invoiceStatus: INVOICE_STATUS_INVOICING,
        invoiceClaimedAt: () => 'now()',
        invoiceError: null,
      })
      .where('id = :chargeId', { chargeId })
      .andWhere(
        `(invoice_status = :available OR (invoice_status = :invoicing AND invoice_claimed_at < now() - make_interval(secs => :ttl)))`,
        {
          available: INVOICE_STATUS_AVAILABLE,
          invoicing: INVOICE_STATUS_INVOICING,
          ttl: INVOICE_CLAIM_TTL_SECONDS,
        },
      )
      .execute();
    return (result.affected ?? 0) > 0;
  }

  /** Vuelve la compra a "disponible" para reintentar. */
  private async release(chargeId: number): Promise<void> {
    await this.dataSource
      .createQueryBuilder()
      .update(Charge)
      .set({ invoiceStatus: INVOICE_STATUS_AVAILABLE, invoiceClaimedAt: null })
      .where('id = :chargeId AND invoice_status = :invoicing', {
        chargeId,
        invoicing: INVOICE_STATUS_INVOICING,
      })
      .execute();
  }

  /** Guarda la factura y marca el cobro como facturado, en una transacción. */
  private async save(
    purchase: Purchase,
    stamped: FacturapiInvoice,
    customer: CustomerFiscalInput,
  ): Promise<PublicInvoice> {
    const issuedAt = stamped.date ? new Date(stamped.date) : new Date();
    const totalCents = pesosToCents(stamped.total);
    try {
      await this.dataSource.transaction(async (m) => {
        await m.query(
          `INSERT INTO invoices (business_id, charge_id, kind, facturapi_id, uuid,
             total_cents, customer_tax_id, customer_legal_name, status, created_at)
           VALUES ($1, $2, 'customer', $3, $4, $5, $6, $7, 'valid', $8)`,
          [
            purchase.row.business_id,
            purchase.row.charge_id,
            stamped.id,
            stamped.uuid,
            totalCents,
            customer.taxId,
            customer.legalName,
            issuedAt,
          ],
        );
        await m.query(
          `UPDATE charges SET invoice_status = $1, invoice_claimed_at = NULL, invoice_error = NULL
            WHERE id = $2`,
          [INVOICE_STATUS_INVOICED, purchase.row.charge_id],
        );
      });
    } catch {
      // La factura ya existe en Facturapi: queda "facturando" y el siguiente intento la concilia.
      this.logger.error(
        `cobro ${purchase.row.charge_id}: factura timbrada (${stamped.id}) pero no se pudo guardar`,
      );
      throw new ServiceUnavailableException(INVOICE_PENDING_RECONCILIATION);
    }
    return toPublicInvoice(purchase.code, stamped.uuid, totalCents, issuedAt);
  }

  /** El correo es un extra: si falla, la factura sigue siendo válida. */
  private async sendEmail(
    api: FacturapiInvoicesApi,
    invoiceId: string,
    email: string,
    chargeId: number,
  ): Promise<void> {
    try {
      await api.sendInvoiceEmail(invoiceId, email);
    } catch (error) {
      this.logger.warn(
        `cobro ${chargeId}: no se pudo enviar el correo de la factura (${error instanceof FacturapiError ? `${error.type} ${error.status ?? ''}` : (error as Error).name})`,
      );
    }
  }

  /**
   * Una venta que ya va en la global (o reservada para ella) solo se factura
   * dentro del plazo (3 meses desde la venta, hora de la Ciudad de México); si la global
   * está en proceso, que intente en unos minutos. Con la nota de crédito ya
   * emitida (`credited`) siempre se puede terminar.
   */
  private assertGlobalSaleOpen(purchase: Purchase): void {
    const { invoice_status: status, paid_at: paidAt } = purchase.row;
    if (
      (status === INVOICE_STATUS_IN_GLOBAL ||
        status === INVOICE_STATUS_IN_GLOBAL_PENDING ||
        status === INVOICE_STATUS_CREDITING) &&
      !isWithinInvoiceWindow(paidAt, new Date())
    )
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        message: INVOICE_WINDOW_EXPIRED,
      });
    if (status === INVOICE_STATUS_IN_GLOBAL_PENDING)
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        message: GLOBAL_CLOSING,
      });
  }

  private alreadyInvoiced(invoice: PublicInvoice): HttpException {
    return new ConflictException({
      statusCode: HttpStatus.CONFLICT,
      message: ALREADY_INVOICED,
      invoice,
    });
  }

  private tooManyAttempts(): HttpException {
    return new HttpException(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: TOO_MANY_REQUESTS_MESSAGE,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/** Estados de una venta que va en la global y se factura con nota de crédito. */
function isGlobalFlow(status: string): boolean {
  return (
    status === INVOICE_STATUS_IN_GLOBAL ||
    status === INVOICE_STATUS_CREDITING ||
    status === INVOICE_STATUS_CREDITED
  );
}

function toPublicInvoice(
  code: string,
  uuid: string,
  totalCents: number,
  issuedAt: Date,
): PublicInvoice {
  return {
    uuid,
    total: centsToPesos(totalCents),
    issuedAt: issuedAt.toISOString(),
    pdfUrl: `/public/invoicing/${code}/pdf`,
    xmlUrl: `/public/invoicing/${code}/xml`,
  };
}
