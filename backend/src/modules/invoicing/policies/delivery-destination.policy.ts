import { createHash } from 'node:crypto';

/**
 * Celular mexicano a 10 dígitos. Acepta espacios, guiones, paréntesis, puntos y
 * el prefijo +52 / 52 / 521. Otra cosa -> null.
 */
export function normalizeMxPhone(input: string): string | null {
  const compact = input.trim().replace(/[\s\-().]/g, '');
  const digits = compact.startsWith('+') ? compact.slice(1) : compact;
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('52')) return digits.slice(2);
  if (digits.length === 13 && digits.startsWith('521')) return digits.slice(3);
  return null;
}

/** "55 •••• 5678". */
export const maskPhone = (phone: string): string =>
  `${phone.slice(0, 2)} •••• ${phone.slice(-4)}`;

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const MAX_EMAIL_LENGTH = 254;

/** Correo en minúsculas y sin espacios alrededor; null si no parece un correo. */
export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL.test(email)) return null;
  return email;
}

/** "cl•••@gmail.com". */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  const local = email.slice(0, at);
  return `${local.slice(0, Math.min(2, local.length))}•••${email.slice(at)}`;
}

/** sha256 del destino ya normalizado: sirve para comparar sin guardar el dato. */
export const hashDestination = (normalized: string): string =>
  createHash('sha256').update(normalized).digest('hex');
