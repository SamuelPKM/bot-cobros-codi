import { invoiceFileResponse } from '@/features/invoicing/services/global-invoices.service';

/** Descarga el XML de una factura del negocio (nota de crédito) con la sesión del panel. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  return invoiceFileResponse((await params).id, 'xml');
}
