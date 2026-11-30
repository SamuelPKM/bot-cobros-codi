'use server';

import { refresh } from 'next/cache';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError } from '@/shared/api/api-client';
import { UNEXPECTED_ERROR, type FormState } from '@/shared/forms/form-state.type';
import {
  parseCertificate,
  parseLegal,
  parseProduct,
  type CertificateField,
  type LegalField,
  type ProductField,
} from '../policies/invoicing-form.policy';

export type LegalState = FormState<LegalField>;
export type CertificateState = FormState<CertificateField>;
export type ProductState = FormState<ProductField>;

const errorOf = (error: unknown) => (error instanceof ApiError ? error.message : UNEXPECTED_ERROR);

/** Guarda los datos fiscales (solo admin; la API lo revisa). */
export async function saveLegal(_previous: LegalState, form: FormData): Promise<LegalState> {
  const parsed = parseLegal(form);
  if (!parsed.ok) {
    return {
      fieldErrors: parsed.fieldErrors,
      values: {
        legalName: String(form.get('legalName') ?? ''),
        taxId: String(form.get('taxId') ?? ''),
        taxSystem: String(form.get('taxSystem') ?? ''),
        zip: String(form.get('zip') ?? ''),
      },
    };
  }
  try {
    await authedRequest('/businesses/me/invoicing/legal', { method: 'PUT', body: parsed.data });
  } catch (error) {
    return { formError: errorOf(error), values: parsed.data };
  }
  refresh();
  return { notice: 'Listo, guardamos tus datos fiscales.' };
}

/** Sube el CSD (multipart). Cóbrale no lo guarda: la API lo pasa al servicio de timbrado. */
export async function uploadCertificate(
  _previous: CertificateState,
  form: FormData,
): Promise<CertificateState> {
  const parsed = parseCertificate(form);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };

  const body = new FormData();
  body.append('cer', parsed.data.cer, parsed.data.cer.name || 'certificado.cer');
  body.append('key', parsed.data.key, parsed.data.key.name || 'llave.key');
  body.append('password', parsed.data.password);
  let notice: string | undefined;
  try {
    const result = await authedRequest<{ notice?: string }>('/businesses/me/invoicing/certificate', {
      method: 'PUT',
      body,
    });
    notice = result?.notice;
  } catch (error) {
    if (error instanceof ApiError && error.status === 413)
      return { formError: 'Cada archivo debe pesar máximo 50 KB' };
    return { formError: errorOf(error) };
  }
  refresh();
  return { notice: notice || 'Listo, tu certificado quedó cargado.' };
}

/** Guarda qué se factura. */
export async function saveProduct(_previous: ProductState, form: FormData): Promise<ProductState> {
  const parsed = parseProduct(form);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };
  try {
    await authedRequest('/businesses/me/invoicing/product', { method: 'PATCH', body: parsed.data });
  } catch (error) {
    return { formError: errorOf(error) };
  }
  refresh();
  return { notice: 'Listo, guardado.' };
}
