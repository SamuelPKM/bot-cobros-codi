import { field, type Parsed } from '@/shared/forms/form-state.type';
import type { InvoiceChannel, InvoiceDelivery } from '../interfaces/invoice-delivery.interface';

export interface InvoiceDeliveryInput {
  channel: InvoiceChannel;
  to: string;
}

const time = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Mismas reglas que la API: POST /charges/:id/invoice-code/send. */
export function parseInvoiceDelivery(form: FormData): Parsed<'to', InvoiceDeliveryInput> {
  const channel = field(form, 'channel');
  const raw = field(form, 'to');
  if (channel === 'whatsapp') {
    const digits = raw.replace(/\D/g, '');
    const phone = digits.length === 12 && digits.startsWith('52') ? digits.slice(2) : digits;
    if (phone.length !== 10) return { ok: false, fieldErrors: { to: 'Escribe un celular de 10 dígitos.' } };
    return { ok: true, data: { channel, to: phone } };
  }
  if (channel === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    return { ok: true, data: { channel, to: raw } };
  }
  return { ok: false, fieldErrors: { to: 'Escribe un correo válido.' } };
}

/** "Enviado por WhatsApp a 55 •••• 5678 · 12:05" */
export function deliveryLine(delivery: InvoiceDelivery): string {
  const how = delivery.automatic ? 'Enviado automático' : 'Enviado';
  const channel = delivery.channel === 'whatsapp' ? 'WhatsApp' : 'correo';
  return `${how} por ${channel} a ${delivery.to} · ${time.format(new Date(delivery.at))}`;
}
