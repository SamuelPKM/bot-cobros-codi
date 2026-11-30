import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/api-client';
import { createServerMocks, formOf } from '../../../../test/mocks/server-mocks';

const m = createServerMocks();
vi.mock('@/features/auth/services/authed-api.service', () => ({
  authedRequest: (...a: unknown[]) => m.authedRequest(...a),
}));
vi.mock('next/cache', () => ({ refresh: () => m.refresh() }));

const { saveLegal, uploadCertificate, saveProduct } = await import('./invoicing.actions');

const legal = { legalName: 'Tacos El Güero', taxId: 'xaxx010101000', taxSystem: '612', zip: '06600' };

describe('saveLegal', () => {
  beforeEach(() => m.reset());

  it('guarda los datos fiscales y refresca', async () => {
    m.authedRequest.mockResolvedValue({ invoicing: {} });
    const state = await saveLegal({}, formOf(legal));
    expect(m.authedRequest).toHaveBeenCalledWith('/businesses/me/invoicing/legal', {
      method: 'PUT',
      body: { ...legal, taxId: 'XAXX010101000' },
    });
    expect(state).toEqual({ notice: 'Listo, guardamos tus datos fiscales.' });
    expect(m.refresh).toHaveBeenCalled();
  });

  it('valida antes de llamar a la API y conserva lo escrito', async () => {
    const state = await saveLegal({}, formOf({ ...legal, zip: '1' }));
    expect(state.fieldErrors?.zip).toBe('El código postal debe tener 5 dígitos');
    expect(state.values?.legalName).toBe('Tacos El Güero');
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it('muestra el error de la API', async () => {
    m.authedRequest.mockRejectedValue(new ApiError(422, 'El RFC no coincide'));
    expect(await saveLegal({}, formOf(legal))).toMatchObject({ formError: 'El RFC no coincide' });
  });
});

describe('uploadCertificate', () => {
  beforeEach(() => m.reset());

  const certForm = () => {
    const f = new FormData();
    f.set('cer', new File(['cer'], 'a.cer'));
    f.set('key', new File(['key'], 'a.key'));
    f.set('password', 'secreta');
    return f;
  };

  it('envía los archivos como multipart y muestra el aviso', async () => {
    m.authedRequest.mockResolvedValue({
      invoicing: {},
      notice: 'Tomamos el RFC de tu certificado: XAXX010101000.',
    });
    const state = await uploadCertificate({}, certForm());
    const [path, options] = m.authedRequest.mock.calls[0];
    expect(path).toBe('/businesses/me/invoicing/certificate');
    expect(options.method).toBe('PUT');
    expect(options.body).toBeInstanceOf(FormData);
    expect((options.body as FormData).get('cer')).toBeInstanceOf(File);
    expect((options.body as FormData).get('key')).toBeInstanceOf(File);
    expect((options.body as FormData).get('password')).toBe('secreta');
    expect(state).toEqual({ notice: 'Tomamos el RFC de tu certificado: XAXX010101000.' });
    expect(m.refresh).toHaveBeenCalled();
  });

  it('sin aviso de la API, confirma que quedó cargado', async () => {
    m.authedRequest.mockResolvedValue({ invoicing: {} });
    expect(await uploadCertificate({}, certForm())).toEqual({
      notice: 'Listo, tu certificado quedó cargado.',
    });
  });

  it('valida antes de llamar a la API', async () => {
    const state = await uploadCertificate({}, formOf({ password: '' }));
    expect(state.fieldErrors?.cer).toBe('Elige tu archivo .cer');
    expect(m.authedRequest).not.toHaveBeenCalled();
  });

  it('muestra el error del servicio y el de tamaño, sin regresar la contraseña', async () => {
    m.authedRequest.mockRejectedValueOnce(new ApiError(422, 'La contraseña es incorrecta.'));
    expect(await uploadCertificate({}, certForm())).toEqual({
      formError: 'La contraseña es incorrecta.',
    });
    m.authedRequest.mockRejectedValueOnce(new ApiError(413, 'Payload too large'));
    expect(await uploadCertificate({}, certForm())).toEqual({
      formError: 'Cada archivo debe pesar máximo 50 KB',
    });
    m.authedRequest.mockRejectedValueOnce(new ApiError(409, 'Primero guarda tus datos fiscales.'));
    expect(await uploadCertificate({}, certForm())).toEqual({
      formError: 'Primero guarda tus datos fiscales.',
    });
  });
});

describe('saveProduct', () => {
  beforeEach(() => m.reset());

  it('guarda qué se factura', async () => {
    m.authedRequest.mockResolvedValue({ invoicing: {} });
    const state = await saveProduct(
      {},
      formOf({ productDescription: 'Consumo', productKey: '90101501', taxRate: '0.16' }),
    );
    expect(m.authedRequest).toHaveBeenCalledWith('/businesses/me/invoicing/product', {
      method: 'PATCH',
      body: { productDescription: 'Consumo', productKey: '90101501', taxRate: 0.16 },
    });
    expect(state).toEqual({ notice: 'Listo, guardado.' });
    expect(m.refresh).toHaveBeenCalled();
  });

  it('valida y muestra errores de la API', async () => {
    const bad = await saveProduct({}, formOf({ productDescription: '', productKey: '1', taxRate: '0' }));
    expect(bad.fieldErrors?.productKey).toBeDefined();
    expect(m.authedRequest).not.toHaveBeenCalled();
    m.authedRequest.mockRejectedValue(new ApiError(503, 'La facturación no está disponible por ahora.'));
    expect(
      await saveProduct({}, formOf({ productDescription: 'a', productKey: '90101501', taxRate: '0' })),
    ).toEqual({ formError: 'La facturación no está disponible por ahora.' });
  });
});
