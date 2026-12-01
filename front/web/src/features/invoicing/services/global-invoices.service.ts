import 'server-only';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError, type BinaryResponse } from '@/shared/api/api-client';
import type { GlobalInvoice } from '../interfaces/global-invoice.interface';

/** Facturas globales del negocio. `query`: "?from=…&to=…". */
export async function listGlobals(query: string): Promise<GlobalInvoice[]> {
  const { globals } = await authedRequest<{ globals: GlobalInvoice[] }>(
    `/businesses/me/invoicing/globals${query}`,
  );
  return globals;
}

/** PDF o XML de una global, listo para que un Route Handler lo devuelva como descarga. */
export async function globalFileResponse(id: string, kind: 'pdf' | 'xml'): Promise<Response> {
  if (!/^\d+$/.test(id)) return new Response('No encontramos esa factura.', { status: 404 });
  try {
    const file = await authedRequest<BinaryResponse>(
      `/businesses/me/invoicing/globals/${id}/${kind}`,
      { responseType: 'binary' },
    );
    return new Response(file.body, {
      headers: {
        'content-type': file.contentType,
        'content-disposition': `attachment; filename="factura-global-${id}.${kind}"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof ApiError)
      return new Response(error.message, {
        status: error.status,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    throw error;
  }
}

/** PDF o XML de cualquier factura del negocio (p. ej. una nota de crédito), como descarga. */
export async function invoiceFileResponse(id: string, kind: 'pdf' | 'xml'): Promise<Response> {
  if (!/^\d+$/.test(id)) return new Response('No encontramos esa factura.', { status: 404 });
  try {
    const file = await authedRequest<BinaryResponse>(
      `/businesses/me/invoicing/invoices/${id}/${kind}`,
      { responseType: 'binary' },
    );
    return new Response(file.body, {
      headers: {
        'content-type': file.contentType,
        'content-disposition': `attachment; filename="nota-de-credito-${id}.${kind}"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof ApiError)
      return new Response(error.message, {
        status: error.status,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    throw error;
  }
}
