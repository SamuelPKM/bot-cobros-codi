'use client';

import { useLayoutEffect, useRef } from 'react';

const storageKey = 'cobrale-tema';

/**
 * Aplica el tema guardado (botón de tema, ver theme-toggle.tsx) al elemento que lo
 * contiene, antes de pintar, para que quien eligió oscuro no vea un destello en claro.
 *
 * - Al cargar la página, el script viene en el HTML y corre mientras el navegador lo lee.
 * - Al llegar navegando dentro de la web (por ejemplo, de la landing a /facturar), React
 *   no ejecuta scripts creados en el navegador y avisa en la consola. Por eso en el
 *   navegador se pinta como `text/plain` (inerte) y el efecto aplica el tema.
 */
const source = `(function(){try{var t=localStorage.getItem("${storageKey}");if(t==="light"||t==="dark")document.currentScript.parentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export function ThemeScript() {
  const ref = useRef<HTMLScriptElement>(null);

  useLayoutEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'light' || saved === 'dark') parent.setAttribute('data-theme', saved);
    } catch {
      // sin acceso a localStorage: se queda el tema por defecto
    }
  }, []);

  return (
    <script
      ref={ref}
      suppressHydrationWarning
      type={typeof window === 'undefined' ? undefined : 'text/plain'}
      dangerouslySetInnerHTML={{ __html: source }}
    />
  );
}
