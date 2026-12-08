'use client';

import { useSyncExternalStore } from 'react';

// Un reloj compartido que avisa cada segundo. En el servidor no hay hora: se pinta vacío.
const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);
const noTimeOnServer = () => null;

/** "Vence en 12:34", y "Venció" cuando llega a cero. Se actualiza cada segundo. */
export function ExpiresCountdown({ expiresAt }: { expiresAt: string }) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, noTimeOnServer);
  if (now === null) return <span className="tabular-nums">&nbsp;</span>;
  const left = Math.max(0, Math.floor(new Date(expiresAt).getTime() / 1000) - now);
  if (left === 0) return <span className="font-medium text-red-700">Venció</span>;
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return <span className={`tabular-nums ${left < 120 ? 'font-medium text-amber-700' : ''}`}>Vence en {text}</span>;
}
