import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { centsToPesos } from '../../../shared/money/money';
import {
  GLOBAL_DAY_NOT_FINISHED,
  GLOBAL_NOT_FOUND,
  GLOBAL_NOT_READY,
  INVOICING_SERVICE_ERROR,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type { InvoiceFile } from '../interfaces/facturapi-api.interface';
import type {
  PublicCreditNote,
  PublicGlobalInvoice,
} from '../interfaces/invoicing.interfaces';
import {
  isRealDate,
  listRange,
  mexicoDate,
} from '../policies/global-invoice.policy';
import { GlobalInvoicingService } from './global-invoicing.service';

interface GlobalRow {
  id: number;
  date: string;
  part: number;
  status: string;
  uuid: string | null;
  total_cents: number;
  error: string | null;
  issued_at: Date | null;
  sales: number;
}

/** Lo que el admin hace con las facturas globales de su negocio: ver, generar y descargar. */
@Injectable()
export class GlobalInvoicesService {
  private readonly logger = new Logger(GlobalInvoicesService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly globals: GlobalInvoicingService,
  ) {}

  async list(
    businessId: number,
    from?: string,
    to?: string,
  ): Promise<{ globals: PublicGlobalInvoice[] }> {
    const range = listRange(from, to, mexicoDate(new Date()));
    if (!range.ok) throw new BadRequestException(range.message);
    return { globals: await this.between(businessId, range.from, range.to) };
  }

  /** Genera (o reintenta) la global de un día que ya terminó. */
  async generate(
    businessId: number,
    date: string,
  ): Promise<{ globals: PublicGlobalInvoice[]; message?: string }> {
    if (!isRealDate(date)) throw new BadRequestException('Esa fecha no existe');
    const now = new Date();
    if (date >= mexicoDate(now))
      throw new UnprocessableEntityException(GLOBAL_DAY_NOT_FINISHED);
    const business = await this.globals.readyBusiness(businessId);
    if (!business) throw new UnprocessableEntityException(GLOBAL_NOT_READY);

    await this.globals.issueDay(business, date, now, true);
    return { globals: await this.between(businessId, date, date) };
  }

  /** El PDF o XML de una global timbrada del negocio. */
  async download(
    businessId: number,
    id: number,
    format: 'pdf' | 'xml',
  ): Promise<InvoiceFile & { filename: string }> {
    const [row] = await this.dataSource.query<
      { facturapi_id: string; date: string }[]
    >(
      `SELECT facturapi_id, to_char(period_date, 'YYYY-MM-DD') AS date
         FROM invoices
        WHERE id = $1 AND business_id = $2 AND kind = 'global'
          AND status = 'valid' AND facturapi_id IS NOT NULL`,
      [id, businessId],
    );
    if (!row) throw new NotFoundException(GLOBAL_NOT_FOUND);
    const business = await this.globals.readyBusiness(businessId);
    if (!business)
      throw new ServiceUnavailableException(INVOICING_SERVICE_ERROR);
    try {
      const file = await this.globals
        .apiFor(business)
        .downloadInvoice(row.facturapi_id, format);
      return { ...file, filename: `factura-global-${row.date}.${format}` };
    } catch (error) {
      this.logger.warn(
        `global ${id}: no se pudo descargar (${error instanceof FacturapiError ? `${error.type} ${error.status ?? ''}` : (error as Error).name})`,
      );
      throw new ServiceUnavailableException(INVOICING_SERVICE_ERROR);
    }
  }

  private async between(
    businessId: number,
    from: string,
    to: string,
  ): Promise<PublicGlobalInvoice[]> {
    const rows = await this.dataSource.query<GlobalRow[]>(
      `SELECT i.id, to_char(i.period_date, 'YYYY-MM-DD') AS date, i.part, i.status, i.uuid,
              i.total_cents, i.error,
              CASE WHEN i.status = 'valid' THEN i.created_at END AS issued_at,
              (SELECT count(*)::int FROM invoice_charges ic WHERE ic.invoice_id = i.id) AS sales
         FROM invoices i
        WHERE i.business_id = $1 AND i.kind = 'global'
          AND i.period_date BETWEEN $2::date AND $3::date
        ORDER BY i.period_date, i.part, i.id`,
      [businessId, from, to],
    );
    const notes = await this.creditNotesOf(rows.map((r) => r.id));
    return rows.map((r) => {
      const own = notes.get(r.id) ?? [];
      return {
        id: r.id,
        date: r.date,
        part: r.part,
        status: r.status,
        uuid: r.uuid,
        total: centsToPesos(r.total_cents),
        salesCount: r.sales,
        error: r.error,
        issuedAt: r.issued_at ? r.issued_at.toISOString() : null,
        creditNotes: own.map((n) => n.note),
        netTotal: centsToPesos(
          r.total_cents - own.reduce((sum, n) => sum + n.cents, 0),
        ),
      };
    });
  }

  /** Las notas de crédito válidas de cada global (por id de la global). */
  private async creditNotesOf(
    globalIds: number[],
  ): Promise<Map<number, { note: PublicCreditNote; cents: number }[]>> {
    const byGlobal = new Map<
      number,
      { note: PublicCreditNote; cents: number }[]
    >();
    if (globalIds.length === 0) return byGlobal;
    const rows = await this.dataSource.query<
      {
        id: number;
        global_id: number;
        uuid: string;
        total_cents: number;
        code: string | null;
        issued_at: Date;
      }[]
    >(
      `SELECT n.id, n.related_invoice_id AS global_id, n.uuid, n.total_cents,
              c.invoice_code AS code, n.created_at AS issued_at
         FROM invoices n LEFT JOIN charges c ON c.id = n.charge_id
        WHERE n.kind = 'credit_note' AND n.status = 'valid'
          AND n.related_invoice_id = ANY($1::int[])
        ORDER BY n.id`,
      [globalIds],
    );
    for (const r of rows) {
      const list = byGlobal.get(r.global_id) ?? [];
      list.push({
        cents: r.total_cents,
        note: {
          id: r.id,
          uuid: r.uuid,
          total: centsToPesos(r.total_cents),
          code: r.code,
          issuedAt: r.issued_at.toISOString(),
        },
      });
      byGlobal.set(r.global_id, list);
    }
    return byGlobal;
  }
}
