/**
 * Catálogos del SAT (CFDI 4.0) para facturar a un cliente: regímenes fiscales
 * del receptor (c_RegimenFiscal) y usos de CFDI (c_UsoCFDI) con los regímenes
 * compatibles de cada uso (matriz del Anexo 20 del SAT).
 *
 * Facturapi sí tiene /catalogs/invoice-uses y /catalogs/tax-systems, pero solo
 * como búsqueda por texto y requieren llave: no traen la compatibilidad
 * régimen-uso. Por eso viven aquí como constante. Es una foto del catálogo;
 * si el SAT lo cambia, se actualiza este archivo.
 */

export type Persona = 'fisica' | 'moral' | 'ambas';

export interface TaxSystemEntry {
  code: string;
  name: string;
  persona: Persona;
}

export interface InvoiceUseEntry {
  code: string;
  name: string;
  /** Regímenes del receptor con los que el SAT permite este uso. */
  taxSystems: string[];
}

/** Regímenes que un receptor puede declarar y para los que existe algún uso. */
export const TAX_SYSTEM_CATALOG: readonly TaxSystemEntry[] = [
  { code: '601', name: 'General de Ley Personas Morales', persona: 'moral' },
  {
    code: '603',
    name: 'Personas Morales con Fines no Lucrativos',
    persona: 'moral',
  },
  {
    code: '605',
    name: 'Sueldos y Salarios e Ingresos Asimilados a Salarios',
    persona: 'fisica',
  },
  { code: '606', name: 'Arrendamiento', persona: 'fisica' },
  {
    code: '607',
    name: 'Régimen de Enajenación o Adquisición de Bienes',
    persona: 'fisica',
  },
  { code: '608', name: 'Demás ingresos', persona: 'fisica' },
  {
    code: '610',
    name: 'Residentes en el Extranjero sin Establecimiento Permanente en México',
    persona: 'ambas',
  },
  {
    code: '611',
    name: 'Ingresos por Dividendos (socios y accionistas)',
    persona: 'fisica',
  },
  {
    code: '612',
    name: 'Personas Físicas con Actividades Empresariales y Profesionales',
    persona: 'fisica',
  },
  { code: '614', name: 'Ingresos por intereses', persona: 'fisica' },
  {
    code: '615',
    name: 'Régimen de los ingresos por obtención de premios',
    persona: 'fisica',
  },
  { code: '616', name: 'Sin obligaciones fiscales', persona: 'fisica' },
  {
    code: '620',
    name: 'Sociedades Cooperativas de Producción que optan por diferir sus ingresos',
    persona: 'moral',
  },
  { code: '621', name: 'Incorporación Fiscal', persona: 'fisica' },
  {
    code: '622',
    name: 'Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras',
    persona: 'ambas',
  },
  {
    code: '623',
    name: 'Opcional para Grupos de Sociedades',
    persona: 'moral',
  },
  { code: '624', name: 'Coordinados', persona: 'moral' },
  {
    code: '625',
    name: 'Régimen de las Actividades Empresariales con ingresos a través de Plataformas Tecnológicas',
    persona: 'fisica',
  },
  {
    code: '626',
    name: 'Régimen Simplificado de Confianza (RESICO)',
    persona: 'ambas',
  },
];

/** Regímenes con actividad empresarial: gastos e inversiones (G01-G03, I01-I08). */
const BUSINESS = [
  '601',
  '603',
  '606',
  '612',
  '620',
  '621',
  '622',
  '623',
  '624',
  '625',
  '626',
];
/** Deducciones personales (D01-D10). */
const PERSONAL = [
  '605',
  '606',
  '607',
  '608',
  '611',
  '612',
  '614',
  '615',
  '625',
];
/** Todos los regímenes del catálogo. */
const ALL = TAX_SYSTEM_CATALOG.map((t) => t.code);

export const INVOICE_USE_CATALOG: readonly InvoiceUseEntry[] = [
  { code: 'G01', name: 'Adquisición de mercancías', taxSystems: BUSINESS },
  {
    code: 'G02',
    name: 'Devoluciones, descuentos o bonificaciones',
    taxSystems: [...BUSINESS, '616'],
  },
  { code: 'G03', name: 'Gastos en general', taxSystems: BUSINESS },
  { code: 'I01', name: 'Construcciones', taxSystems: BUSINESS },
  {
    code: 'I02',
    name: 'Mobiliario y equipo de oficina por inversiones',
    taxSystems: BUSINESS,
  },
  { code: 'I03', name: 'Equipo de transporte', taxSystems: BUSINESS },
  { code: 'I04', name: 'Equipo de cómputo y accesorios', taxSystems: BUSINESS },
  {
    code: 'I05',
    name: 'Dados, troqueles, moldes, matrices y herramental',
    taxSystems: BUSINESS,
  },
  { code: 'I06', name: 'Comunicaciones telefónicas', taxSystems: BUSINESS },
  { code: 'I07', name: 'Comunicaciones satelitales', taxSystems: BUSINESS },
  { code: 'I08', name: 'Otra maquinaria y equipo', taxSystems: BUSINESS },
  {
    code: 'D01',
    name: 'Honorarios médicos, dentales y gastos hospitalarios',
    taxSystems: PERSONAL,
  },
  {
    code: 'D02',
    name: 'Gastos médicos por incapacidad o discapacidad',
    taxSystems: PERSONAL,
  },
  { code: 'D03', name: 'Gastos funerales', taxSystems: PERSONAL },
  { code: 'D04', name: 'Donativos', taxSystems: PERSONAL },
  {
    code: 'D05',
    name: 'Intereses reales efectivamente pagados por créditos hipotecarios (casa habitación)',
    taxSystems: PERSONAL,
  },
  {
    code: 'D06',
    name: 'Aportaciones voluntarias al SAR',
    taxSystems: PERSONAL,
  },
  {
    code: 'D07',
    name: 'Primas por seguros de gastos médicos',
    taxSystems: PERSONAL,
  },
  {
    code: 'D08',
    name: 'Gastos de transportación escolar obligatoria',
    taxSystems: PERSONAL,
  },
  {
    code: 'D09',
    name: 'Depósitos en cuentas para el ahorro, primas de planes de pensiones',
    taxSystems: PERSONAL,
  },
  {
    code: 'D10',
    name: 'Pagos por servicios educativos (colegiaturas)',
    taxSystems: PERSONAL,
  },
  { code: 'S01', name: 'Sin efectos fiscales', taxSystems: ALL },
];

export function personaOfTaxId(taxId: string): 'fisica' | 'moral' {
  return taxId.length === 13 ? 'fisica' : 'moral';
}

export function taxSystemAllowsPersona(
  taxSystem: string,
  persona: 'fisica' | 'moral',
): boolean {
  const entry = TAX_SYSTEM_CATALOG.find((t) => t.code === taxSystem);
  return (
    entry !== undefined &&
    (entry.persona === 'ambas' || entry.persona === persona)
  );
}

/** Códigos de uso CFDI que el SAT permite para un régimen. */
export function usesAllowedFor(taxSystem: string): string[] {
  return INVOICE_USE_CATALOG.filter((u) =>
    u.taxSystems.includes(taxSystem),
  ).map((u) => u.code);
}
