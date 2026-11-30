import { describe, expect, it } from 'vitest';
import { formOf } from '../../../../test/mocks/server-mocks';
import {
  MAX_CERTIFICATE_BYTES,
  parseCertificate,
  parseLegal,
  parseProduct,
} from './invoicing-form.policy';

const legal = { legalName: ' Tacos El Güero ', taxId: ' xaxx010101000 ', taxSystem: '612', zip: '06600' };

describe('parseLegal', () => {
  it('limpia y pasa el RFC a mayúsculas', () => {
    expect(parseLegal(formOf(legal))).toEqual({
      ok: true,
      data: { legalName: 'Tacos El Güero', taxId: 'XAXX010101000', taxSystem: '612', zip: '06600' },
    });
    expect(parseLegal(formOf({ ...legal, taxId: 'ABC010101AB1' })).ok).toBe(true);
  });

  it('mensajes de la API', () => {
    expect(parseLegal(formOf({ legalName: '', taxId: 'ABC', taxSystem: '999', zip: '123' }))).toEqual({
      ok: false,
      fieldErrors: {
        legalName: 'El nombre fiscal debe tener de 1 a 100 caracteres',
        taxId: 'Escribe un RFC válido (12 o 13 caracteres)',
        taxSystem: 'Elige un régimen fiscal de la lista',
        zip: 'El código postal debe tener 5 dígitos',
      },
    });
    expect(parseLegal(formOf({ ...legal, legalName: 'a'.repeat(101) })).ok).toBe(false);
  });
});

describe('parseProduct', () => {
  it('valida y convierte el IVA a número', () => {
    expect(
      parseProduct(formOf({ productDescription: ' Consumo ', productKey: '90101501', taxRate: '0.16' })),
    ).toEqual({ ok: true, data: { productDescription: 'Consumo', productKey: '90101501', taxRate: 0.16 } });
    expect(
      parseProduct(formOf({ productDescription: 'x', productKey: '90101501', taxRate: '0' })),
    ).toMatchObject({ ok: true, data: { taxRate: 0 } });
  });

  it('mensajes de la API', () => {
    expect(parseProduct(formOf({ productDescription: '', productKey: '123', taxRate: '0.5' }))).toEqual({
      ok: false,
      fieldErrors: {
        productDescription: 'La descripción debe tener de 1 a 100 caracteres',
        productKey: 'La clave de producto del SAT debe tener 8 dígitos',
        taxRate: 'El IVA debe ser 0% o 16%',
      },
    });
  });
});

describe('parseCertificate', () => {
  const file = (name: string, size = 10) => new File([new Uint8Array(size)], name);
  const form = (over: Record<string, FormDataEntryValue> = {}) => {
    const f = new FormData();
    f.set('cer', file('a.cer'));
    f.set('key', file('a.key'));
    f.set('password', 'secreta');
    for (const [k, v] of Object.entries(over)) f.set(k, v);
    return f;
  };

  it('acepta los dos archivos y la contraseña', () => {
    const r = parseCertificate(form());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.password).toBe('secreta');
  });

  it('pide lo que falta', () => {
    const r = parseCertificate(form({ cer: new File([], ''), key: new File([], ''), password: '' }));
    expect(r).toEqual({
      ok: false,
      fieldErrors: {
        cer: 'Elige tu archivo .cer',
        key: 'Elige tu archivo .key',
        password: 'Escribe la contraseña de tu llave privada',
      },
    });
  });

  it('rechaza archivos de más de 50 KB', () => {
    expect(MAX_CERTIFICATE_BYTES).toBe(50 * 1024);
    const r = parseCertificate(form({ cer: file('a.cer', MAX_CERTIFICATE_BYTES + 1) }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { cer: 'Cada archivo debe pesar máximo 50 KB' } });
  });
});
