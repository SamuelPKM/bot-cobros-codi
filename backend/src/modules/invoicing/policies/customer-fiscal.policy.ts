import { TAX_ID_PATTERN, isZip } from './fiscal-data.policy';
import {
  INVOICE_USE_CATALOG,
  TAX_SYSTEM_CATALOG,
  personaOfTaxId,
  taxSystemAllowsPersona,
  usesAllowedFor,
} from './sat-catalogs.policy';

export interface CustomerFiscalInput {
  legalName: string;
  taxId: string;
  taxSystem: string;
  zip: string;
  email: string;
  use: string;
}

export interface FiscalIssue {
  /** Campo del cuerpo que la persona debe corregir. */
  field: keyof CustomerFiscalInput;
  /** Mensaje para la persona, en español. */
  message: string;
}

export type CustomerFiscalResult =
  { ok: true; value: CustomerFiscalInput } | { ok: false; issue: FiscalIssue };

export const GENERIC_TAX_IDS = ['XAXX010101000', 'XEXX010101000'];
export const GENERIC_TAX_ID_MESSAGE =
  'Para factura a público en general no necesitas pedirla.';

const MAX_LEGAL_NAME = 254;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fail = (
  field: FiscalIssue['field'],
  message: string,
): CustomerFiscalResult => ({ ok: false, issue: { field, message } });

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/**
 * Valida y normaliza los datos fiscales que captura el cliente (RFC en
 * mayúsculas, textos recortados). Devuelve el primer problema con un mensaje
 * claro; la regla de compatibilidad régimen-persona-uso es la del SAT.
 */
export function validateCustomerFiscal(
  raw: Partial<Record<keyof CustomerFiscalInput, unknown>>,
): CustomerFiscalResult {
  const legalName = text(raw.legalName);
  const taxId = text(raw.taxId).toUpperCase();
  const taxSystem = text(raw.taxSystem);
  const zip = text(raw.zip);
  const email = text(raw.email);
  const use = text(raw.use).toUpperCase();

  if (legalName.length < 1 || legalName.length > MAX_LEGAL_NAME)
    return fail(
      'legalName',
      'Escribe tu nombre o razón social tal como aparece en tu constancia de situación fiscal (hasta 254 caracteres).',
    );

  if (GENERIC_TAX_IDS.includes(taxId))
    return fail('taxId', GENERIC_TAX_ID_MESSAGE);
  if (!TAX_ID_PATTERN.test(taxId))
    return fail(
      'taxId',
      'Escribe un RFC válido de 12 o 13 caracteres, sin espacios.',
    );

  if (!TAX_SYSTEM_CATALOG.some((t) => t.code === taxSystem))
    return fail('taxSystem', 'Elige un régimen fiscal de la lista.');
  const persona = personaOfTaxId(taxId);
  if (!taxSystemAllowsPersona(taxSystem, persona))
    return fail(
      'taxSystem',
      persona === 'fisica'
        ? 'Ese régimen fiscal es de personas morales; tu RFC es de persona física.'
        : 'Ese régimen fiscal es de personas físicas; tu RFC es de persona moral.',
    );

  if (!isZip(zip)) return fail('zip', 'El código postal debe tener 5 dígitos.');

  if (!EMAIL.test(email) || email.length > 254)
    return fail('email', 'Escribe un correo electrónico válido.');

  if (!INVOICE_USE_CATALOG.some((u) => u.code === use))
    return fail('use', 'Elige un uso de CFDI de la lista.');
  if (!usesAllowedFor(taxSystem).includes(use))
    return fail(
      'use',
      'Ese uso de CFDI no está permitido para tu régimen fiscal. Elige otro de la lista.',
    );

  return { ok: true, value: { legalName, taxId, taxSystem, zip, email, use } };
}
