import type { Parsed } from '@/shared/forms/form-state.type';
import type {
  CfdiUseOption,
  InvoiceField,
  InvoiceRequest,
  InvoicingCatalogs,
  Persona,
  TaxSystemOption,
} from '../interfaces/invoice-portal.interface';

export const INVOICE_FIELDS: readonly InvoiceField[] = ['legalName', 'taxId', 'taxSystem', 'zip', 'email', 'use'];

/** RFC sin espacios y en mayúsculas, como lo pide el SAT. */
export const cleanTaxId = (value: string): string => value.replace(/\s+/g, '').toUpperCase();

/** 13 caracteres = persona física, 12 = moral. Con otra longitud todavía no se sabe. */
export function personaOf(taxId: string): Persona | null {
  const rfc = cleanTaxId(taxId);
  if (rfc.length === 13) return 'fisica';
  if (rfc.length === 12) return 'moral';
  return null;
}

/** Regímenes que el SAT permite para ese tipo de persona. */
export function taxSystemsFor(catalogs: InvoicingCatalogs, persona: Persona | null): TaxSystemOption[] {
  if (!persona) return [];
  return catalogs.taxSystems.filter((t) => t.persona === persona || t.persona === 'ambas');
}

/** Usos de CFDI permitidos con ese régimen. */
export function usesFor(catalogs: InvoicingCatalogs, taxSystem: string): CfdiUseOption[] {
  if (!taxSystem) return [];
  return catalogs.uses.filter((u) => u.taxSystems.includes(taxSystem));
}

/** Código tal como lo escribió la persona, listo para la URL (la API lo normaliza). */
export function cleanCode(value: string): string {
  return value.replace(/[^0-9a-z]/gi, '').toUpperCase().slice(0, 16);
}

/** El código en grupos de 4 para leerlo fácil: ABCD-2345. */
export function formatCode(code: string): string {
  return cleanCode(code).replace(/(.{4})(?=.)/g, '$1-');
}

/**
 * Revisión rápida antes de llamar a la API, con los mismos mensajes que daría ella.
 * La API vuelve a validar todo, incluida la compatibilidad de régimen y uso.
 */
export function parseInvoiceForm(form: FormData): Parsed<InvoiceField, InvoiceRequest> {
  const value = (name: InvoiceField) => String(form.get(name) ?? '').trim();
  const data: InvoiceRequest = {
    legalName: value('legalName').replace(/\s+/g, ' '),
    taxId: cleanTaxId(value('taxId')),
    taxSystem: value('taxSystem'),
    zip: value('zip'),
    email: value('email'),
    use: value('use'),
  };
  const fieldErrors: Partial<Record<InvoiceField, string>> = {};

  if (!data.legalName) fieldErrors.legalName = 'Escribe tu nombre o razón social como en tu constancia fiscal.';
  else if (data.legalName.length > 254) fieldErrors.legalName = 'El nombre es demasiado largo.';

  if (!personaOf(data.taxId)) fieldErrors.taxId = 'El RFC tiene 13 caracteres (persona física) o 12 (persona moral).';
  else if (data.taxId === 'XAXX010101000' || data.taxId === 'XEXX010101000')
    fieldErrors.taxId = 'Para factura a público en general no necesitas pedirla.';

  if (!data.taxSystem) fieldErrors.taxSystem = 'Elige tu régimen fiscal.';
  if (!/^\d{5}$/.test(data.zip)) fieldErrors.zip = 'El código postal debe tener 5 dígitos.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) fieldErrors.email = 'Escribe un correo válido.';
  if (!data.use) fieldErrors.use = 'Elige el uso de la factura.';

  return Object.keys(fieldErrors).length ? { ok: false, fieldErrors } : { ok: true, data };
}

export const isInvoiceField = (value: unknown): value is InvoiceField =>
  typeof value === 'string' && (INVOICE_FIELDS as readonly string[]).includes(value);
