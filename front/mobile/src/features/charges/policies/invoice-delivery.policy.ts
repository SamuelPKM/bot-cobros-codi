import { formatTime } from '@/shared/format/format';
import type { InvoiceChannel, InvoiceDeliveryRecord } from '../interfaces/public-charge.interface';
import { normalizePhone } from './new-charge-form.policy';

const CHANNEL_NAME: Record<InvoiceChannel, string> = { whatsapp: 'WhatsApp', email: 'correo' };

export type InvoiceTarget = { ok: true; to: string } | { ok: false; error: string };

/** Mismas reglas que la API al mandar el código. */
export function parseInvoiceTarget(channel: InvoiceChannel, input: string): InvoiceTarget {
  if (channel === 'whatsapp') {
    const phone = normalizePhone(input);
    return phone ? { ok: true, to: phone } : { ok: false, error: 'Escribe un celular de 10 dígitos.' };
  }
  const email = input.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? { ok: true, to: email }
    : { ok: false, error: 'Escribe un correo válido.' };
}

/** "Enviado por WhatsApp a 55 •••• 5678 · 12:05" del envío más reciente, o null. */
export function deliveryLine(deliveries: InvoiceDeliveryRecord[]): string | null {
  const last = deliveries
    .filter((d) => d.sent)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())[0];
  if (!last) return null;
  const how = `${CHANNEL_NAME[last.channel]}${last.automatic ? ' (automático)' : ''}`;
  return `Enviado por ${how} a ${last.to} · ${formatTime(last.at)}`;
}
