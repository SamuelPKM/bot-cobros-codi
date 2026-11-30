import {
  INVOICE_USE_CATALOG,
  TAX_SYSTEM_CATALOG,
  personaOfTaxId,
  taxSystemAllowsPersona,
  usesAllowedFor,
} from './sat-catalogs.policy';

describe('sat-catalogs.policy', () => {
  it('cada régimen tiene código de 3 dígitos, nombre y tipo de persona', () => {
    expect(TAX_SYSTEM_CATALOG.length).toBeGreaterThan(10);
    for (const t of TAX_SYSTEM_CATALOG) {
      expect(t.code).toMatch(/^\d{3}$/);
      expect(t.name.length).toBeGreaterThan(3);
      expect(['fisica', 'moral', 'ambas']).toContain(t.persona);
    }
    expect(new Set(TAX_SYSTEM_CATALOG.map((t) => t.code)).size).toBe(
      TAX_SYSTEM_CATALOG.length,
    );
  });

  it('cada uso de CFDI solo lista regímenes del catálogo y no se repite', () => {
    const codes = new Set(TAX_SYSTEM_CATALOG.map((t) => t.code));
    expect(new Set(INVOICE_USE_CATALOG.map((u) => u.code)).size).toBe(
      INVOICE_USE_CATALOG.length,
    );
    for (const u of INVOICE_USE_CATALOG) {
      expect(u.code).toMatch(/^[A-Z]{1,2}\d{2}$/);
      expect(u.taxSystems.length).toBeGreaterThan(0);
      for (const t of u.taxSystems) expect(codes.has(t)).toBe(true);
    }
  });

  it('cada régimen del catálogo tiene al menos un uso disponible', () => {
    for (const t of TAX_SYSTEM_CATALOG)
      expect(usesAllowedFor(t.code).length).toBeGreaterThan(0);
  });

  it('G03 es de actividad empresarial y personas morales; sueldos (605) usa deducciones personales', () => {
    expect(usesAllowedFor('601')).toContain('G03');
    expect(usesAllowedFor('612')).toContain('G03');
    expect(usesAllowedFor('626')).toContain('G03');
    expect(usesAllowedFor('605')).not.toContain('G03');
    expect(usesAllowedFor('605')).toContain('D01');
    expect(usesAllowedFor('616')).toContain('S01');
    expect(usesAllowedFor('616')).not.toContain('G01');
  });

  it('el uso por definir (P01) ya no existe en CFDI 4.0', () => {
    expect(INVOICE_USE_CATALOG.map((u) => u.code)).not.toContain('P01');
  });

  it('personaOfTaxId: 13 caracteres es física y 12 moral', () => {
    expect(personaOfTaxId('PELA800101AB1')).toBe('fisica');
    expect(personaOfTaxId('ABC101010AB1')).toBe('moral');
  });

  it('taxSystemAllowsPersona respeta el tipo de persona del régimen', () => {
    expect(taxSystemAllowsPersona('601', 'moral')).toBe(true);
    expect(taxSystemAllowsPersona('601', 'fisica')).toBe(false);
    expect(taxSystemAllowsPersona('612', 'fisica')).toBe(true);
    expect(taxSystemAllowsPersona('612', 'moral')).toBe(false);
    expect(taxSystemAllowsPersona('626', 'fisica')).toBe(true);
    expect(taxSystemAllowsPersona('626', 'moral')).toBe(true);
    expect(taxSystemAllowsPersona('999', 'moral')).toBe(false);
  });
});
