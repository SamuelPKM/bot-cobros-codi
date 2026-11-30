import 'server-only';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import type { InvoicingSettings } from '../interfaces/invoicing-settings.interface';

/** La configuración de facturación del negocio del admin. */
export async function getInvoicingSettings(): Promise<InvoicingSettings> {
  const { invoicing } = await authedRequest<{ invoicing: InvoicingSettings }>(
    '/businesses/me/invoicing',
  );
  return invoicing;
}
