import { field, type Parsed } from '@/shared/forms/form-state.type';
import { isTaxSystem } from '../constants/tax-systems.constants';

export const MAX_CERTIFICATE_BYTES = 50 * 1024;

export type LegalField = 'legalName' | 'taxId' | 'taxSystem' | 'zip';
export type ProductField = 'productKey' | 'productDescription' | 'taxRate';
export type CertificateField = 'cer' | 'key' | 'password';

export interface LegalInput {
  legalName: string;
  taxId: string;
  taxSystem: string;
  zip: string;
}

export interface ProductInput {
  productKey: string;
  productDescription: string;
  taxRate: 0 | 0.16;
}

export interface CertificateInput {
  cer: File;
  key: File;
  password: string;
}

/** Mismas reglas que la API: PUT /businesses/me/invoicing/legal. */
export function parseLegal(form: FormData): Parsed<LegalField, LegalInput> {
  const legalName = field(form, 'legalName');
  const taxId = field(form, 'taxId').toUpperCase();
  const taxSystem = field(form, 'taxSystem');
  const zip = field(form, 'zip');
  const fieldErrors: Partial<Record<LegalField, string>> = {};
  if (legalName.length < 1 || legalName.length > 100)
    fieldErrors.legalName = 'El nombre fiscal debe tener de 1 a 100 caracteres';
  if (!/^[A-ZÑ&0-9]{12,13}$/.test(taxId))
    fieldErrors.taxId = 'Escribe un RFC válido (12 o 13 caracteres)';
  if (!isTaxSystem(taxSystem)) fieldErrors.taxSystem = 'Elige un régimen fiscal de la lista';
  if (!/^\d{5}$/.test(zip)) fieldErrors.zip = 'El código postal debe tener 5 dígitos';
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, data: { legalName, taxId, taxSystem, zip } };
}

/** Mismas reglas que la API: PATCH /businesses/me/invoicing/product. */
export function parseProduct(form: FormData): Parsed<ProductField, ProductInput> {
  const productDescription = field(form, 'productDescription');
  const productKey = field(form, 'productKey');
  const rate = field(form, 'taxRate');
  const fieldErrors: Partial<Record<ProductField, string>> = {};
  if (productDescription.length < 1 || productDescription.length > 100)
    fieldErrors.productDescription = 'La descripción debe tener de 1 a 100 caracteres';
  if (!/^\d{8}$/.test(productKey))
    fieldErrors.productKey = 'La clave de producto del SAT debe tener 8 dígitos';
  if (rate !== '0' && rate !== '0.16') fieldErrors.taxRate = 'El IVA debe ser 0% o 16%';
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, data: { productKey, productDescription, taxRate: rate === '0' ? 0 : 0.16 } };
}

/** Revisa los archivos del CSD antes de mandarlos (la API vuelve a revisar). */
export function parseCertificate(form: FormData): Parsed<CertificateField, CertificateInput> {
  const cer = form.get('cer');
  const key = form.get('key');
  const password = String(form.get('password') ?? '');
  const fieldErrors: Partial<Record<CertificateField, string>> = {};
  const check = (name: 'cer' | 'key', file: FormDataEntryValue | null, missing: string) => {
    if (!(file instanceof File) || file.size === 0) fieldErrors[name] = missing;
    else if (file.size > MAX_CERTIFICATE_BYTES)
      fieldErrors[name] = 'Cada archivo debe pesar máximo 50 KB';
  };
  check('cer', cer, 'Elige tu archivo .cer');
  check('key', key, 'Elige tu archivo .key');
  if (password.length === 0) fieldErrors.password = 'Escribe la contraseña de tu llave privada';
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, data: { cer: cer as File, key: key as File, password } };
}
