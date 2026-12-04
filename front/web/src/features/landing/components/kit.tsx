import type { CSSProperties } from 'react';

/**
 * Piezas chicas que usan varias secciones de la landing. Las clases (`btn`, `wrap`,
 * `ui`...) son del kit de diseño en public/assets; ver landing-page.tsx.
 */

/** Variables CSS en línea (`--fit-max`, `--ax`...), que el tipo de `style` no acepta solo. */
export function cssVars(vars: Record<string, string>): CSSProperties {
  return vars as CSSProperties;
}

/** La flecha que llevan los botones principales. */
export function Arrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

/**
 * El ícono de Cóbrale (el mismo dibujo que app/icon.svg y shared/ui/logo.tsx). Cada uso
 * necesita su propio `id` para el degradado, porque la página lo pinta varias veces.
 */
export function CobraleMark({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <path d="M42.6 21.4 A15 15 0 1 0 42.6 42.6" fill="none" stroke="#ffffff" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="43.5" cy="32" r="5" fill="#bef264" />
    </svg>
  );
}
