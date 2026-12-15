import Link from 'next/link';
import type { ReactNode } from 'react';
import '@/features/landing/landing.css';
import { LogoMark } from './logo';
import { ThemeScript } from './theme-script';
import { ThemeToggle } from './theme-toggle';

/**
 * Página suelta de Cóbrale (demo, ayuda, regreso del pago): los colores, letras y tema
 * claro u oscuro de la landing, con una barra de arriba con el logo y el botón de tema.
 */
export function BrandPage({ children }: { children: ReactNode }) {
  return (
    <div
      suppressHydrationWarning
      className="landing relative isolate flex min-h-dvh flex-1 flex-col bg-paper font-brand text-ink"
    >
      <ThemeScript />
      {/* Una banda verde suave arriba, como en /facturar. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[26rem] bg-[linear-gradient(180deg,var(--l-pine-soft),transparent)] opacity-80"
      />
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-[72rem] items-center gap-4 px-4 py-3 md:px-6">
          <Link href="/" className="flex items-center gap-2 text-[1.375rem] font-semibold tracking-[-0.03em]">
            <LogoMark size={32} />
            Cóbrale
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
