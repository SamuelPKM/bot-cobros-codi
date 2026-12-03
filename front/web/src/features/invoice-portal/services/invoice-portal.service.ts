import 'server-only';
import { ApiError } from '@/shared/api/api-client';
import { apiRequest } from '@/shared/api/server-api';
import type { InvoicingCatalogs, Purchase } from '../interfaces/invoice-portal.interface';

export type PurchaseLookup = { ok: true; purchase: Purchase } | { ok: false; status: number; message: string };

/** La compra de ese código (sin datos personales). La API normaliza el código. */
export async function getPurchase(code: string): Promise<PurchaseLookup> {
  try {
    const { purchase } = await apiRequest<{ purchase: Purchase }>(
      `/public/invoicing/${encodeURIComponent(code)}`,
    );
    return { ok: true, purchase };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, status: error.status, message: error.message };
    throw error;
  }
}

/** Regímenes y usos de CFDI del SAT, para armar el formulario solo con opciones válidas. */
export async function getCatalogs(): Promise<InvoicingCatalogs> {
  return apiRequest<InvoicingCatalogs>('/public/invoicing/catalogs');
}
