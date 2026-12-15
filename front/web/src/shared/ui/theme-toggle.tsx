'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'cobrale-tema';
/** Aviso entre botones de tema (el del encabezado y el del menú) para que su etiqueta coincida. */
const THEME_EVENT = 'cobrale-tema';
type Theme = 'light' | 'dark';

/** Dónde va data-theme: el contenedor .landing de la página (landing, /facturar, /entrar...). */
function landingRoot(): HTMLElement {
  return document.querySelector<HTMLElement>('.landing') ?? document.documentElement;
}

function currentTheme(): Theme {
  const set = landingRoot().dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return 'light';
}

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Cambia entre tema claro y oscuro. Sin elección, la landing va en claro (lo
 * resuelve el CSS, así que no hay parpadeo); la elección se recuerda en este navegador.
 * Los íconos se muestran por CSS según el tema, así que el HTML del servidor y el del
 * navegador son iguales.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [label, setLabel] = useState('Cambiar tema');

  useEffect(() => {
    // El script del layout ya aplicó el tema guardado antes de pintar; esto lo cubre al
    // llegar con una navegación del lado del cliente (ahí ese script no corre).
    const saved = savedTheme();
    if (saved) {
      landingRoot().dataset.theme = saved;
    }
    // Sincroniza la etiqueta con el tema que ya está en pantalla (se resolvió por CSS).
    const sync = () => setLabel(currentTheme() === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  function toggle() {
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    landingRoot().dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento (modo privado): el cambio dura mientras la página esté abierta.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title="Cambiar tema"
      className={
        className ??
        'grid size-11 flex-none place-items-center rounded-full border border-line bg-card text-ink transition hover:border-ink active:scale-95 motion-reduce:transition-none'
      }
    >
      <span className="theme-moon">
        <MoonIcon />
      </span>
      <span className="theme-sun">
        <SunIcon />
      </span>
    </button>
  );
}

function MoonIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
