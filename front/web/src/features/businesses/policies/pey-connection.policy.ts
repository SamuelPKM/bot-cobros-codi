import type { PublicBusiness, WebhookRejectionReason } from '../interfaces/public-business.interface';

/**
 * Cómo va la conexión con pey (los avisos de pago):
 * - needs_secret: falta pegar la clave secreta del webhook.
 * - rejected: pey sí manda avisos, pero el último no pasó (ver `reason`).
 * - waiting: todo configurado, aún no llega el primer aviso.
 * - working: el último aviso llegó bien.
 */
export type PeyConnection =
  | { state: 'needs_secret'; peyIsSending: boolean }
  | { state: 'rejected'; reason: WebhookRejectionReason; at: string }
  | { state: 'waiting' }
  | { state: 'working'; at: string };

export function peyConnection(business: PublicBusiness): PeyConnection {
  const rejection = business.lastWebhookRejection;
  const rejectedAfterLastOk =
    rejection !== null &&
    (business.lastWebhookAt === null || Date.parse(rejection.at) > Date.parse(business.lastWebhookAt));

  if (!business.webhookConfigured)
    return { state: 'needs_secret', peyIsSending: rejection?.reason === 'no_secret' };
  if (rejectedAfterLastOk && rejection.reason !== 'no_secret')
    return { state: 'rejected', reason: rejection.reason, at: rejection.at };
  if (business.lastWebhookAt) return { state: 'working', at: business.lastWebhookAt };
  return { state: 'waiting' };
}

/** Qué pasó y qué hacer, para la persona (sin términos técnicos). */
export const REJECTION_HELP: Record<WebhookRejectionReason, { title: string; fix: string }> = {
  signature: {
    title: 'pey sí manda los avisos, pero la clave secreta no coincide',
    fix: 'Pasa cuando la clave es de otra API key o se cambió en pey. En pey, abre el engrane de tu API key, copia la clave secreta (o genera una nueva) y pégala otra vez en el paso 2.',
  },
  timestamp: {
    title: 'Un aviso de pey llegó con más de 5 minutos de retraso',
    fix: 'Casi siempre se arregla solo con el siguiente aviso. Si se repite, escríbenos.',
  },
  no_secret: {
    title: 'pey ya manda avisos, pero falta la clave secreta',
    fix: 'Pégala en el paso 2.',
  },
  malformed: {
    title: 'Llegó un aviso incompleto',
    fix: 'Revisa en pey que la dirección del webhook sea exactamente la del paso 2.',
  },
};

const relative = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' });

/** "hace 3 minutos", "hace 2 días"… */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['second', 60],
    ['minute', 60],
    ['hour', 24],
    ['day', 30],
    ['month', 12],
  ];
  let value = seconds;
  for (const [unit, size] of steps) {
    if (Math.abs(value) < size) return relative.format(value, unit);
    value = Math.round(value / size);
  }
  return relative.format(value, 'year');
}
