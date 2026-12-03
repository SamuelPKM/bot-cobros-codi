'use client';

import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { routes } from '../content';
import { ThemeToggle } from './theme-toggle';

/**
 * Menú de secciones para pantallas angostas (abajo de 1120 px, donde no cabe el menú
 * completo). Se cierra al elegir una sección, con Escape o al tocar fuera.
 */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-mobile-menu]')) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div data-mobile-menu className="min-[1120px]:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => setOpen((value) => !value)}
        className="grid size-11 place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-ink motion-reduce:transition-none"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="mobile-menu absolute inset-x-0 top-full border-b border-line bg-paper shadow-[0_24px_40px_-28px_rgb(15_36_29/0.35)]"
      >
        <nav aria-label="Secciones" className="mx-auto grid max-w-[72rem] px-4 py-3 md:px-6">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center border-b border-line text-[1.0625rem] font-semibold hover:text-pine"
            >
              {link.label}
            </a>
          ))}
          <div className="flex items-center justify-between gap-4 pt-3">
            <Link href={routes.login} className="flex min-h-11 items-center font-semibold hover:text-pine">
              Entrar
            </Link>
            <span className="flex items-center gap-3 text-sm text-muted">
              Tema
              <ThemeToggle />
            </span>
          </div>
        </nav>
      </div>
    </div>
  );
}
