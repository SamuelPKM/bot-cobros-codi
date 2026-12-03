import { describe, expect, it } from 'vitest';
import type { InvoicingCatalogs } from '../interfaces/invoice-portal.interface';
import { cleanCode, formatCode, personaOf, taxSystemsFor, usesFor } from './invoice-form.policy';

const catalogs: InvoicingCatalogs = {
  taxSystems: [
    { code: '601', name: 'General de Ley Personas Morales', persona: 'moral' },
    { code: '612', name: 'Personas Físicas con Actividades Empresariales', persona: 'fisica' },
    { code: '626', name: 'RESICO', persona: 'ambas' },
  ],
  uses: [
    { code: 'G03', name: 'Gastos en general', taxSystems: ['601', '612', '626'] },
    { code: 'D01', name: 'Honorarios médicos', taxSystems: ['612'] },
  ],
};

describe('invoice-form.policy', () => {
  it('el RFC dice si es persona física (13) o moral (12)', () => {
    expect(personaOf('pela 800101 ab1')).toBe('fisica');
    expect(personaOf('ABC010101AB1')).toBe('moral');
    expect(personaOf('ABC')).toBeNull();
  });

  it('solo muestra los regímenes de ese tipo de persona', () => {
    expect(taxSystemsFor(catalogs, 'moral').map((t) => t.code)).toEqual(['601', '626']);
    expect(taxSystemsFor(catalogs, 'fisica').map((t) => t.code)).toEqual(['612', '626']);
    expect(taxSystemsFor(catalogs, null)).toEqual([]);
  });

  it('solo muestra los usos permitidos con el régimen', () => {
    expect(usesFor(catalogs, '601').map((u) => u.code)).toEqual(['G03']);
    expect(usesFor(catalogs, '612').map((u) => u.code)).toEqual(['G03', 'D01']);
    expect(usesFor(catalogs, '')).toEqual([]);
  });

  it('limpia y agrupa el código', () => {
    expect(cleanCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(formatCode('abcd2345')).toBe('ABCD-2345');
  });
});
