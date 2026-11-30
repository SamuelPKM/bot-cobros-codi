import {
  INVOICE_CODE_ALPHABET,
  INVOICE_CODE_LENGTH,
  generateInvoiceCode,
  normalizeInvoiceCode,
} from './invoice-code.policy';

describe('generateInvoiceCode', () => {
  it('el alfabeto es Crockford base32 sin I, L, O, U (32 símbolos)', () => {
    expect(INVOICE_CODE_ALPHABET).toHaveLength(32);
    expect(new Set(INVOICE_CODE_ALPHABET).size).toBe(32);
    for (const banned of ['I', 'L', 'O', 'U'])
      expect(INVOICE_CODE_ALPHABET).not.toContain(banned);
    expect(INVOICE_CODE_ALPHABET).toBe('0123456789ABCDEFGHJKMNPQRSTVWXYZ');
  });

  it('genera 8 caracteres del alfabeto', () => {
    expect(INVOICE_CODE_LENGTH).toBe(8);
    for (let i = 0; i < 200; i++)
      expect(generateInvoiceCode()).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
  });

  it('usa la fuente de bytes inyectada: cada byte elige un símbolo (módulo 32)', () => {
    const random = jest.fn((n: number) =>
      Uint8Array.from({ length: n }, (_, i) => i * 32 + i),
    );
    // bytes 0, 33, 66, ... -> índices 0, 1, 2, ... 7
    expect(generateInvoiceCode(random)).toBe('01234567');
    expect(random).toHaveBeenCalledWith(8);
  });

  it('es aleatorio: 1000 códigos no se repiten', () => {
    const codes = new Set(
      Array.from({ length: 1000 }, () => generateInvoiceCode()),
    );
    expect(codes.size).toBe(1000);
  });
});

describe('normalizeInvoiceCode', () => {
  it('pasa a mayúsculas y quita espacios y guiones', () => {
    expect(normalizeInvoiceCode(' ab12-cd34 ')).toBe('AB12CD34');
    expect(normalizeInvoiceCode('ab12 cd34')).toBe('AB12CD34');
    expect(normalizeInvoiceCode('ab12_cd34')).toBe('AB12CD34');
  });

  it('aplica Crockford: O es 0, I y L son 1', () => {
    expect(normalizeInvoiceCode('O0IL1ABC')).toBe('00111ABC');
    expect(normalizeInvoiceCode('oilabcde')).toBe('011ABCDE');
  });

  it('devuelve null si no es un código bien formado', () => {
    for (const value of [
      '',
      'ABC',
      'ABCDEFGHJ',
      'ABCDEFG!',
      'ABCDEFGU',
      '../../etc',
    ])
      expect(normalizeInvoiceCode(value)).toBeNull();
  });

  it('un código generado se reconoce a sí mismo', () => {
    for (let i = 0; i < 100; i++) {
      const code = generateInvoiceCode();
      expect(normalizeInvoiceCode(code)).toBe(code);
    }
  });
});
