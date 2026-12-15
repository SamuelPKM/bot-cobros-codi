'use client';

import { AnimatePresence, m, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { LogoMark } from '@/shared/ui/logo';
import { mainAction, routes } from '../content';
import { duration, ease } from '../motion';
import { buttonArrow, buttonPrimary, container } from '../ui';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { ArrowRightIcon } from './icons';
import { useSignedIn } from './use-signed-in';

interface SiteHeaderProps {
  links: { href: string; label: string }[];
}

/** La sección que está a la vista, para marcar su enlace. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        let best: string | null = null;
        let bestRatio = 0;
        for (const [id, ratio] of seen) {
          if (ratio > bestRatio) {
            best = id;
            bestRatio = ratio;
          }
        }
        setActive(best);
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01, 0.25, 0.5, 1] },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

/**
 * La barra de arriba. Transparente sobre la portada; al bajar toma fondo y borde. Debajo
 * corre una línea con el avance de la lectura, y el enlace de la sección a la vista queda
 * marcado. Abajo de 1024 px los enlaces, Entrar y el tema pasan a un menú. Con la sesión
 * iniciada, Entrar y Registrar se cambian por un aviso y el botón para volver al panel.
 */
export function SiteHeader({ links }: SiteHeaderProps) {
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [ids] = useState(() => links.map((link) => link.href.slice(1)));
  const active = useActiveSection(ids);
  const signedIn = useSignedIn();

  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12));

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-site-header]')) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      data-site-header
      className={`sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-300 ease-out-soft motion-reduce:transition-none ${
        solid ? 'border-b border-line bg-paper/85 backdrop-blur-xl' : 'border-b border-transparent bg-transparent'
      }`}
    >
      <a
        href="#contenido"
        className="sr-only rounded-full bg-pine px-4 py-2.5 font-semibold text-paper focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50"
      >
        Saltar al contenido
      </a>

      <div className={`${container} flex h-16 items-center gap-3 md:h-[4.5rem]`}>
        <a href="#inicio" className="flex min-h-11 items-center gap-2.5 text-[1.25rem] font-semibold tracking-[-0.03em]">
          <LogoMark size={30} />
          Cóbrale
        </a>

        <nav aria-label="Secciones" className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1 text-[0.9375rem]">
            {links.map((link) => {
              const isActive = active === link.href.slice(1);
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative isolate flex min-h-11 items-center whitespace-nowrap rounded-full px-3 2xl:px-3.5 transition-colors duration-200 ${
                      isActive ? 'text-ink' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {isActive && (
                      <m.span
                        layoutId="nav-active"
                        aria-hidden="true"
                        className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-full bg-pine-soft"
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                      />
                    )}
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 xl:ml-3">
          <span className="hidden xl:contents">
            <ThemeToggle />
          </span>
          {signedIn ? (
            <>
              <span className="hidden items-center gap-2 whitespace-nowrap px-2 text-[0.875rem] font-semibold text-muted sm:flex">
                <span aria-hidden="true" className="relative flex size-2.5">
                  <span className="absolute inset-0 rounded-full bg-paid/40 motion-safe:animate-ping" />
                  <span className="relative size-2.5 rounded-full bg-paid" />
                </span>
                Sesión iniciada
              </span>
              <Link href={routes.panel} className={`${buttonPrimary} min-h-11! gap-2! px-4! text-[0.9375rem]!`}>
                <span className="sm:hidden">Mi panel</span>
                <span className="hidden sm:inline">Ir a mi panel</span>
                <ArrowRightIcon className={buttonArrow} />
              </Link>
            </>
          ) : (
            <>
              <Link href={routes.login} className="hidden min-h-11 items-center px-2 text-[0.9375rem] font-semibold hover:text-pine sm:flex">
                Entrar
              </Link>
              <Link href={routes.register} aria-label={mainAction} className={`${buttonPrimary} min-h-11! gap-2! px-4! text-[0.9375rem]!`}>
                <span aria-hidden="true" className="sm:hidden">
                  Registrarme
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  {mainAction}
                </span>
              </Link>
            </>
          )}
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((value) => !value)}
            className="grid size-11 place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-ink/40 xl:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <m.path
                initial={false}
                animate={{ d: open ? 'M6 6L18 18' : 'M4 8L20 8' }}
                transition={{ duration: duration.fast, ease: ease.inOut }}
              />
              <m.path
                initial={false}
                animate={{ d: open ? 'M18 6L6 18' : 'M4 16L20 16' }}
                transition={{ duration: duration.fast, ease: ease.inOut }}
              />
            </svg>
          </button>
        </div>
      </div>

      <m.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-pine"
        style={{ scaleX: progress, opacity: scrolled ? 1 : 0 }}
      />

      <AnimatePresence>
        {open && (
          <m.div
            ref={panelRef}
            id={panelId}
            key="menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            className="absolute inset-x-0 top-full border-b border-line bg-paper shadow-[0_24px_40px_-28px_rgb(15_36_29/0.35)] xl:hidden"
          >
            <nav aria-label="Secciones" className={`${container} grid py-3`}>
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center justify-between border-b border-line text-[1.0625rem] font-semibold hover:text-pine"
                >
                  {link.label}
                  {active === link.href.slice(1) && <span aria-hidden="true" className="size-2 rounded-full bg-pine" />}
                </a>
              ))}
              <div className="flex items-center justify-between gap-4 pt-3">
                {signedIn ? (
                  <Link href={routes.panel} className="flex min-h-11 items-center gap-2 font-semibold text-pine">
                    <span aria-hidden="true" className="size-2 rounded-full bg-paid" />
                    Sesión iniciada · Ir a mi panel
                  </Link>
                ) : (
                  <Link href={routes.login} className="flex min-h-11 items-center font-semibold hover:text-pine">
                    Entrar
                  </Link>
                )}
                <span className="flex items-center gap-3 text-sm text-muted">
                  Tema
                  <ThemeToggle />
                </span>
              </div>
            </nav>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
