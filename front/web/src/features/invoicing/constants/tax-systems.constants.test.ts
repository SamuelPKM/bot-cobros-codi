import { describe, expect, it } from 'vitest';
import { TAX_SYSTEMS, isTaxSystem } from './tax-systems.constants';

describe('TAX_SYSTEMS', () => {
  it('trae códigos de 3 dígitos únicos, con nombre', () => {
    const codes = TAX_SYSTEMS.map((t) => t.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const t of TAX_SYSTEMS) {
      expect(t.code).toMatch(/^\d{3}$/);
      expect(t.name.length).toBeGreaterThan(0);
    }
  });

  it('incluye los regímenes más comunes', () => {
    for (const c of ['601', '612', '621', '626']) expect(isTaxSystem(c)).toBe(true);
    expect(isTaxSystem('999')).toBe(false);
  });
});
