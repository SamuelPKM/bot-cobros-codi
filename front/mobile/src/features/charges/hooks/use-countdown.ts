import { useEffect, useState } from 'react';
import { remainingLabel } from '../policies/charge-countdown.policy';

/** "Vence en 4:32", al día cada segundo; null si no hay vencimiento. */
export function useCountdown(expiresAt: string | null): string | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    // Al cambiar de intento se recalcula de inmediato, no al siguiente segundo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return remainingLabel(expiresAt, now);
}
