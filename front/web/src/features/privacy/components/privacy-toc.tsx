'use client';

import { m } from 'motion/react';
import { useEffect, useState } from 'react';

/**
 * Índice del aviso de privacidad. Marca la sección que se está leyendo: la última cuyo
 * título ya subió del 35 % de la pantalla (antes de la primera, la primera).
 */
export function PrivacyToc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const targets = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => !!el);
    if (!targets.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let current = targets[0].id;
      for (const el of targets) if (el.getBoundingClientRect().top <= line) current = el.id;
      // Al final de la página, las últimas secciones no alcanzan esa altura: se marca la última.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd) current = targets[targets.length - 1].id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav aria-label="Contenido del aviso">
      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-muted">Contenido</p>
      <ol className="mt-3 grid gap-0.5">
        {items.map((item, i) => {
          const on = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={on ? 'location' : undefined}
                className={`relative isolate flex min-h-10 items-center gap-3 rounded-xl px-3 py-1.5 text-[0.875rem] leading-snug transition-colors ${
                  on ? 'font-semibold text-pine' : 'text-muted hover:text-ink'
                }`}
              >
                {on && (
                  <m.span
                    layoutId="privacy-toc"
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-xl bg-pine-soft"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  />
                )}
                <span className="font-figures text-[0.75rem] tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                {item.title}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
