import { cleanCode } from '@/features/invoice-portal/policies/invoice-form.policy';
import { ApiError, type BinaryResponse } from '@/shared/api/api-client';
import { apiRequest } from '@/shared/api/server-api';

const FORMATS = {
  pdf: 'application/pdf',
  xml: 'application/xml',
} as const;

/**
 * Descarga el PDF o el XML de una factura. El navegador nunca habla con la API:
 * esta ruta lo pide y lo devuelve como archivo.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/facturar/[codigo]/[formato]'>,
): Promise<Response> {
  const { codigo, formato } = await params;
  const code = cleanCode(codigo);
  if (!code || !(formato in FORMATS)) return new Response('No encontrado', { status: 404 });
  const format = formato as keyof typeof FORMATS;

  try {
    const file = await apiRequest<BinaryResponse>(
      `/public/invoicing/${encodeURIComponent(code)}/${format}`,
      { responseType: 'binary', accept: FORMATS[format] },
    );
    return new Response(file.body, {
      headers: {
        'content-type': file.contentType,
        'content-disposition': `attachment; filename="factura-${code}.${format}"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
      },
    });
  } catch (error) {
    // De regreso a la página de la compra con el aviso, en vez de un "archivo" con el texto del error.
    if (error instanceof ApiError)
      return new Response(null, {
        status: 303,
        headers: {
          location: `/facturar?codigo=${encodeURIComponent(code)}&descarga=error`,
          'cache-control': 'no-store',
          'referrer-policy': 'no-referrer',
        },
      });
    throw error;
  }
}
