import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-client';
import { createServerMocks } from '../../../../test/mocks/server-mocks';

const m = createServerMocks();
vi.mock('@/features/auth/services/authed-api.service', () => ({ authedRequest: m.authedRequest }));

const { listGlobals, globalFileResponse, invoiceFileResponse } = await import('./global-invoices.service');

describe('invoiceFileResponse', () => {
  beforeEach(() => m.reset());
  const file = { body: new TextEncoder().encode('<xml/>').buffer, contentType: 'application/xml' };

  it('descarga cualquier factura con la sesión y la entrega como adjunto', async () => {
    m.authedRequest.mockResolvedValue(file);
    const res = await invoiceFileResponse('34', 'xml');
    expect(m.authedRequest).toHaveBeenCalledWith('/businesses/me/invoicing/invoices/34/xml', {
      responseType: 'binary',
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/xml');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="nota-de-credito-34.xml"');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('un id que no es número no llega a la API', async () => {
    const res = await invoiceFileResponse('../x', 'pdf');
    expect(res.status).toBe(404);
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it('error de la API: mismo estado y mensaje', async () => {
    m.authedRequest.mockRejectedValue(new ApiError(404, 'No encontramos esa factura.'));
    const res = await invoiceFileResponse('34', 'pdf');
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('No encontramos esa factura.');
  });
});

describe('listGlobals', () => {
  beforeEach(() => m.reset());
  it('pide el rango y regresa la lista', async () => {
    m.authedRequest.mockResolvedValue({ globals: [{ id: 1 }] });
    expect(await listGlobals('?from=2026-11-01&to=2026-11-30')).toEqual([{ id: 1 }]);
    expect(m.authedRequest).toHaveBeenCalledWith(
      '/businesses/me/invoicing/globals?from=2026-11-01&to=2026-11-30',
    );
  });
});

describe('globalFileResponse', () => {
  beforeEach(() => m.reset());
  const file = { body: new TextEncoder().encode('%PDF').buffer, contentType: 'application/pdf' };

  it('descarga el archivo con la sesión y lo entrega como adjunto', async () => {
    m.authedRequest.mockResolvedValue(file);
    const res = await globalFileResponse('12', 'pdf');
    expect(m.authedRequest).toHaveBeenCalledWith('/businesses/me/invoicing/globals/12/pdf', {
      responseType: 'binary',
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="factura-global-12.pdf"');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(await res.text()).toBe('%PDF');
  });

  it('un id que no es número no llega a la API', async () => {
    const res = await globalFileResponse('../x', 'xml');
    expect(res.status).toBe(404);
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it('error de la API: mismo estado y mensaje', async () => {
    m.authedRequest.mockRejectedValue(new ApiError(404, 'No encontramos esa factura.'));
    const res = await globalFileResponse('12', 'xml');
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('No encontramos esa factura.');
  });
});
