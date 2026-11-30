import {
  validateCustomerFiscal,
  type CustomerFiscalInput,
} from './customer-fiscal.policy';

const valid: CustomerFiscalInput = {
  legalName: 'Ana Pérez López',
  taxId: 'PELA800101AB1',
  taxSystem: '612',
  zip: '44940',
  email: 'ana@example.com',
  use: 'G03',
};

const issue = (changes: Partial<CustomerFiscalInput>) => {
  const result = validateCustomerFiscal({ ...valid, ...changes });
  return result.ok ? null : result.issue;
};

describe('validateCustomerFiscal', () => {
  it('acepta datos válidos de persona física y moral', () => {
    expect(validateCustomerFiscal(valid).ok).toBe(true);
    expect(
      validateCustomerFiscal({
        ...valid,
        legalName: 'Tacos del Norte',
        taxId: 'TNO101010AB1',
        taxSystem: '601',
      }).ok,
    ).toBe(true);
  });

  it('normaliza: recorta, RFC en mayúsculas', () => {
    const result = validateCustomerFiscal({
      ...valid,
      legalName: '  Ana Pérez  ',
      taxId: ' pela800101ab1 ',
      email: ' ana@example.com ',
    });
    expect(result).toEqual({
      ok: true,
      value: {
        ...valid,
        legalName: 'Ana Pérez',
        taxId: 'PELA800101AB1',
        email: 'ana@example.com',
      },
    });
  });

  it('RFC genérico: pide no facturar a público en general', () => {
    for (const taxId of ['XAXX010101000', 'XEXX010101000'])
      expect(issue({ taxId })).toEqual({
        field: 'taxId',
        message: 'Para factura a público en general no necesitas pedirla.',
      });
  });

  it('RFC con formato inválido', () => {
    for (const taxId of [
      '',
      'ABC',
      'PELA800101AB',
      'PELA801301AB1',
      'PELA800101AB12',
    ])
      expect(issue({ taxId })?.field).toBe('taxId');
  });

  it('régimen: del catálogo y compatible con el tipo de persona del RFC', () => {
    expect(issue({ taxSystem: '999' })?.field).toBe('taxSystem');
    // 601 es de personas morales y el RFC es de persona física.
    expect(issue({ taxSystem: '601' })).toMatchObject({ field: 'taxSystem' });
    // 612 es de personas físicas y el RFC es de persona moral.
    expect(issue({ taxId: 'TNO101010AB1' })).toMatchObject({
      field: 'taxSystem',
    });
  });

  it('uso CFDI: del catálogo y compatible con el régimen', () => {
    expect(issue({ use: 'ZZ9' })?.field).toBe('use');
    expect(issue({ use: 'P01' })?.field).toBe('use');
    // 605 (sueldos) no admite G03.
    expect(issue({ taxSystem: '605', use: 'G03' })).toMatchObject({
      field: 'use',
    });
    expect(
      validateCustomerFiscal({ ...valid, taxSystem: '605', use: 'D01' }).ok,
    ).toBe(true);
  });

  it('código postal de 5 dígitos', () => {
    for (const zip of ['', '1234', '123456', 'abcde'])
      expect(issue({ zip })?.field).toBe('zip');
  });

  it('nombre de 1 a 254 caracteres', () => {
    expect(issue({ legalName: '   ' })?.field).toBe('legalName');
    expect(issue({ legalName: 'a'.repeat(255) })?.field).toBe('legalName');
    expect(
      validateCustomerFiscal({ ...valid, legalName: 'a'.repeat(254) }).ok,
    ).toBe(true);
  });

  it('correo válido', () => {
    for (const email of ['', 'ana', 'ana@', '@example.com', 'a b@example.com'])
      expect(issue({ email })?.field).toBe('email');
  });

  it('los mensajes están en español y terminan en punto', () => {
    for (const changes of [
      { taxId: 'x' },
      { taxSystem: '999' },
      { zip: '1' },
      { email: 'x' },
      { use: 'ZZ9' },
      { legalName: '' },
    ])
      expect(issue(changes)?.message).toMatch(/^[A-ZÁÉÍÓÚ].+\.$/);
  });
});
