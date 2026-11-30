import { isTaxId, isTaxSystem, isZip } from './fiscal-data.policy';

describe('fiscal-data.policy', () => {
  describe('isTaxId (RFC)', () => {
    it('acepta RFC de persona moral (12) y física (13), y los genéricos', () => {
      for (const rfc of [
        'ABC101010AB1',
        'XAXX010101000',
        'XEXX010101000',
        'GODE561231GR8',
        'Ñ&A101010AB1',
      ])
        expect(isTaxId(rfc)).toBe(true);
    });

    it('rechaza longitud, fecha, minúsculas o símbolos inválidos', () => {
      for (const rfc of [
        '',
        'ABC101010AB',
        'ABC101010AB12',
        'abc101010ab1',
        'ABC101310AB1',
        'ABC100010AB1',
        'ABC101032AB1',
        'AB1101010AB1',
        'ABC101010A-1',
      ])
        expect(isTaxId(rfc)).toBe(false);
    });
  });

  describe('isTaxSystem (c_RegimenFiscal)', () => {
    it('acepta códigos del catálogo del SAT', () => {
      for (const code of ['601', '612', '616', '621', '626'])
        expect(isTaxSystem(code)).toBe(true);
    });

    it('rechaza lo que no es del catálogo', () => {
      for (const code of ['', '60', '6011', '999', 'abc', '600', '617'])
        expect(isTaxSystem(code)).toBe(false);
    });
  });

  describe('isZip', () => {
    it('lleva exactamente 5 dígitos', () => {
      expect(isZip('44940')).toBe(true);
      expect(isZip('01000')).toBe(true);
      for (const zip of ['4494', '449400', 'abcde', '4494a', ''])
        expect(isZip(zip)).toBe(false);
    });
  });
});
