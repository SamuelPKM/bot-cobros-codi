'use client';

import { useSyncExternalStore } from 'react';

/**
 * true cuando la media query se cumple. En el servidor y en el primer render del
 * navegador devuelve false, así que el HTML coincide y no hay error de hidratación.
 */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  );
}
