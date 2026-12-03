import { globalFileResponse } from '@/features/invoicing/services/global-invoices.service';

/** Descarga el PDF de una factura global con la sesión del panel (sin sesión, a Entrar). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  return globalFileResponse((await params).id, 'pdf');
}
