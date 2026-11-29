export const EXPIRED_LABEL = 'Venció, pide un QR o liga nueva';

/** "Vence en 4:32" (mm:ss); null si no hay vencimiento válido. */
export function remainingLabel(expiresAt: string | null, now: number): string | null {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return null;
  const seconds = Math.ceil((end - now) / 1000);
  if (seconds <= 0) return EXPIRED_LABEL;
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return `Vence en ${mm}:${ss}`;
}
