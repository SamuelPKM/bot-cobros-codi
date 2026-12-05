'use client';

import { m, type Variants } from 'motion/react';
import type { ReactNode } from 'react';
import { fadeUp, inView, lineUp, staggerGroup } from '../motion';

type Tag = 'div' | 'section' | 'ul' | 'ol' | 'li' | 'p' | 'header' | 'dl';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** La variante que usa al entrar; por defecto sube y aparece. */
  variants?: Variants;
  as?: Tag;
  delay?: number;
}

/**
 * Lo que va adentro aparece cuando llega a la pantalla (una sola vez). Es un componente
 * del cliente pequeño: lo de adentro puede venir del servidor.
 */
export function Reveal({ children, className, variants = fadeUp, as = 'div', delay = 0 }: RevealProps) {
  const Component = m[as];
  return (
    <Component
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={inView}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </Component>
  );
}

/** Un grupo cuyos `RevealItem` entran uno tras otro. */
export function RevealGroup({
  children,
  className,
  as = 'div',
  gap,
  delay,
}: {
  children: ReactNode;
  className?: string;
  as?: Tag;
  gap?: number;
  delay?: number;
}) {
  const Component = m[as];
  return (
    <Component className={className} variants={staggerGroup(gap, delay)} initial="hidden" whileInView="show" viewport={inView}>
      {children}
    </Component>
  );
}

export function RevealItem({ children, className, as = 'div', variants = fadeUp }: RevealProps) {
  const Component = m[as];
  return (
    <Component className={className} variants={variants}>
      {children}
    </Component>
  );
}

/**
 * Un título que entra línea por línea desde detrás de una máscara. Cada elemento de
 * `lines` es una línea; el texto completo queda para lectores de pantalla.
 */
export function MaskedLines({
  lines,
  className,
  as: Heading = 'h2',
  id,
  onLoad = false,
}: {
  lines: ReactNode[];
  className?: string;
  as?: 'h1' | 'h2';
  id?: string;
  /** true: entra al cargar la página (la portada); false: cuando llega a la pantalla. */
  onLoad?: boolean;
}) {
  const trigger = onLoad ? { animate: 'show' } : { whileInView: 'show', viewport: inView };
  return (
    <Heading id={id} className={className}>
      <m.span className="block" variants={staggerGroup(0.09, onLoad ? 0.1 : 0)} initial="hidden" {...trigger}>
        {lines.map((line, i) => (
          <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
            <m.span className="block" variants={lineUp}>
              {line}
            </m.span>
            {/* un espacio entre renglones, para que el título se lea "con un" y no "conun" */}
            {i < lines.length - 1 && ' '}
          </span>
        ))}
      </m.span>
    </Heading>
  );
}
