import { formatTime } from '@/shared/format/format';
import type { PublicAttempt, PublicCharge } from '../interfaces/public-charge.interface';
import type { AttemptKind } from '../types/charge.types';

export interface Hero {
  tone: 'waiting' | 'paid' | 'inactive';
  title: string;
  hint: string | null;
}

const PAID_VIA: Record<AttemptKind, string> = { push: 'Push al celular', qr: 'QR', link: 'Liga' };

const WAITING_HINT: Record<AttemptKind, string> = {
  push: 'Le llegó la solicitud a la app de su banco',
  qr: 'Pídele que escanee el código',
  link: 'Comparte la liga con tu cliente',
};

/** El último intento que sigue vigente (pendiente) de un cobro pendiente. */
export function currentAttempt(charge: PublicCharge): PublicAttempt | null {
  if (charge.status !== 'pending') return null;
  return charge.attempts.filter((a) => a.status === 'pending').at(-1) ?? null;
}

export function heroFor(charge: PublicCharge): Hero {
  if (charge.status === 'paid') {
    const parts = [
      charge.paidVia ? PAID_VIA[charge.paidVia] : null,
      charge.paidAt ? formatTime(charge.paidAt) : null,
    ].filter(Boolean);
    return { tone: 'paid', title: 'Pagado', hint: parts.length ? parts.join(' · ') : null };
  }
  if (charge.status === 'pending') {
    const attempt = currentAttempt(charge);
    return { tone: 'waiting', title: 'Esperando el pago', hint: attempt ? WAITING_HINT[attempt.kind] : null };
  }
  return {
    tone: 'inactive',
    title: charge.status === 'expired' ? 'Venció sin pagarse' : 'Cancelado',
    hint: null,
  };
}
