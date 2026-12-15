'use client';

import { useEffect, useState } from 'react';

/**
 * Si este navegador tiene la sesión iniciada (lo responde /api/sesion). Mientras no se
 * sabe, o si falla, cuenta como sin sesión: la barra muestra Entrar, como siempre.
 */
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/sesion', { cache: 'no-store', signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<{ signedIn?: boolean }>) : null))
      .then((body) => setSignedIn(body?.signedIn === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return signedIn;
}
