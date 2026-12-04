'use client';

import { LazyMotion, MotionConfig, domMax } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Envuelve la página de inicio: carga las funciones de Motion una sola vez (LazyMotion,
 * con los componentes `m.*`) y respeta "reducir movimiento" del sistema: con él activo,
 * Motion quita los desplazamientos y deja solo cambios de opacidad.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
