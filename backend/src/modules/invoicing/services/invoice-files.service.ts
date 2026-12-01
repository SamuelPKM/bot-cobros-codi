import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  INVOICE_FILE_NOT_FOUND,
  INVOICING_SERVICE_ERROR,
} from '../constants/invoicing.constants';
import { FacturapiError } from '../errors/facturapi.error';
import type { InvoiceFile } from '../interfaces/facturapi-api.interface';
import { GlobalInvoicingService } from './global-invoicing.service';

/** El PDF o XML de cualquier factura timbrada del negocio: del cliente, global o nota de crédito. */
@Injectable()
export class InvoiceFilesService {
  private readonly logger = new Logger(InvoiceFilesService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly globals: GlobalInvoicingService,
  ) {}

  async download(
    businessId: number,
    id: number,
    format: 'pdf' | 'xml',
  ): Promise<InvoiceFile & { filename: string }> {
    const [row] = await this.dataSource.query<
      {
        facturapi_id: string;
        kind: string;
        uuid: string;
        date: string | null;
      }[]
    >(
      `SELECT facturapi_id, kind, uuid, to_char(period_date, 'YYYY-MM-DD') AS date
         FROM invoices
        WHERE id = $1 AND business_id = $2 AND status = 'valid'
          AND facturapi_id IS NOT NULL`,
      [id, businessId],
    );
    if (!row) throw new NotFoundException(INVOICE_FILE_NOT_FOUND);
    const business = await this.globals.readyBusiness(businessId);
    if (!business)
      throw new ServiceUnavailableException(INVOICING_SERVICE_ERROR);
    try {
      const file = await this.globals
        .apiFor(business)
        .downloadInvoice(row.facturapi_id, format);
      return { ...file, filename: `${baseName(row)}.${format}` };
    } catch (error) {
      this.logger.warn(
        `factura ${id}: no se pudo descargar (${error instanceof FacturapiError ? `${error.type} ${error.status ?? ''}` : (error as Error).name})`,
      );
      throw new ServiceUnavailableException(INVOICING_SERVICE_ERROR);
    }
  }
}

function baseName(row: {
  kind: string;
  uuid: string;
  date: string | null;
}): string {
  if (row.kind === 'global') return `factura-global-${row.date ?? row.uuid}`;
  if (row.kind === 'credit_note') return `nota-de-credito-${row.uuid}`;
  return `factura-${row.uuid}`;
}
