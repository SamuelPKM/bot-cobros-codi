import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-client';
import { createServerMocks, formOf } from '../../../../test/mocks/server-mocks';

const m = createServerMocks();
vi.mock('@/shared/api/server-api', () => ({ apiRequest: m.apiRequest }));

const { issueInvoice } = await import('./issue-invoice.action');

const invoice = {
  uuid: '39c85a3f-275b-4341-b259-e8971d9f8a94',
  total: 150,
  issuedAt: '2026-11-29T18:00:00.000Z',
  pdfUrl: '/public/invoicing/ABCD2345/pdf',
  xmlUrl: '/public/invoicing/ABCD2345/xml',
};

const form = (over: Record<string, string> = {}) =>
  formOf({
    legalName: ' Ana  Pérez López ',
    taxId: 'pela800101ab1',
    taxSystem: '612',
    zip: '44940',
    email: 'ana@example.com',
    use: 'G03',
    ...over,
  });

describe('issueInvoice', () => {
  beforeEach(() => m.reset());

  it('timbra con los datos limpios y regresa la factura', async () => {
    m.apiRequest.mockResolvedValue({ invoice });
    const state = await issueInvoice('ABCD2345', {}, form());
    expect(m.apiRequest).toHaveBeenCalledWith('/public/invoicing/ABCD2345', {
      method: 'POST',
      body: {
        legalName: 'Ana Pérez López',
        taxId: 'PELA800101AB1',
        taxSystem: '612',
        zip: '44940',
        email: 'ana@example.com',
        use: 'G03',
      },
    });
    expect(state).toEqual({ invoice });
  });

  it('no llama a la API si faltan datos', async () => {
    const state = await issueInvoice('ABCD2345', {}, form({ zip: '449', taxId: 'ABC' }));
    expect(m.apiRequest).not.toHaveBeenCalled();
    expect(state.fieldErrors).toMatchObject({
      zip: 'El código postal debe tener 5 dígitos.',
      taxId: expect.stringMatching(/13 caracteres/),
    });
    expect(state.values?.zip).toBe('449');
  });

  it('un 422 con field marca ese campo', async () => {
    m.apiRequest.mockRejectedValue(
      new ApiError(422, 'Ese uso de CFDI no está permitido para tu régimen fiscal.', { field: 'use' }),
    );
    const state = await issueInvoice('ABCD2345', {}, form());
    expect(state.fieldErrors).toEqual({ use: 'Ese uso de CFDI no está permitido para tu régimen fiscal.' });
    expect(state.values?.email).toBe('ana@example.com');
  });

  it('un 409 de compra ya facturada muestra la factura existente', async () => {
    m.apiRequest.mockRejectedValue(new ApiError(409, 'Esta compra ya tiene factura.', { invoice }));
    await expect(issueInvoice('ABCD2345', {}, form())).resolves.toEqual({ invoice, alreadyInvoiced: true });
  });

  it('otros errores se muestran arriba del botón', async () => {
    m.apiRequest.mockRejectedValue(
      new ApiError(503, 'Este negocio todavía no puede facturar. Pídele que active la facturación.'),
    );
    const state = await issueInvoice('ABCD2345', {}, form());
    expect(state.formError).toMatch(/todavía no puede facturar/);
  });
});
