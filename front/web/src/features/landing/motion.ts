import type { Transition, Variants } from 'motion/react';

/**
 * El sistema de movimiento de la página de inicio. Todas las animaciones salen de aquí,
 * así que cambiar una duración o una curva la cambia en toda la página.
 *
 * Reglas:
 * - Solo se anima transform y opacity (no mueve el layout ni provoca saltos).
 * - Con "reducir movimiento" en el sistema, MotionRoot (motion-root.tsx) apaga los
 *   desplazamientos y deja solo cambios de opacidad.
 * - En el celular las distancias son más cortas (ver `distance`).
 */

/** Curvas: `out` para lo que entra, `inOut` para lo que cambia de estado. */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

/** Duraciones en segundos. */
export const duration = {
  fast: 0.2,
  base: 0.45,
  slow: 0.7,
  reveal: 0.9,
} as const;

/** Cuánto se desplaza algo al entrar, en píxeles. */
export const distance = {
  sm: 12,
  md: 24,
  lg: 40,
} as const;

/** Pausa entre elementos de un grupo que entra escalonado. */
export const stagger = {
  tight: 0.05,
  base: 0.08,
  loose: 0.14,
} as const;

export const springSoft: Transition = { type: 'spring', stiffness: 260, damping: 30, mass: 0.8 };

/** Cuándo cuenta como "a la vista" una sección: una vez, con un margen para que no entre tarde. */
export const inView = { once: true, margin: '0px 0px -12% 0px' } as const;

/** Sube y aparece. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: distance.md },
  show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease: ease.out } },
};

/** Solo aparece (para lo que no debe moverse). */
export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: duration.slow, ease: ease.out } },
};

/** Un grupo cuyos hijos entran uno tras otro. */
export function staggerGroup(gap: number = stagger.base, delay = 0): Variants {
  return {
    hidden: {},
    show: { transition: { staggerChildren: gap, delayChildren: delay } },
  };
}

/** Línea de un título que sube desde detrás de una máscara (el contenedor recorta). */
export const lineUp: Variants = {
  hidden: { y: '105%' },
  show: { y: '0%', transition: { duration: duration.reveal, ease: ease.out } },
};

/** Una pantalla de producto que entra con un poco de escala. */
export const mockIn: Variants = {
  hidden: { opacity: 0, y: distance.lg, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.reveal, ease: ease.out } },
};

/** Un aviso que aparece desde arriba (notificaciones de pago). */
export const noticeIn: Variants = {
  hidden: { opacity: 0, y: -distance.sm, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: springSoft },
  exit: { opacity: 0, y: -distance.sm, scale: 0.98, transition: { duration: duration.fast, ease: ease.inOut } },
};

/** Cambio entre dos estados de una misma pantalla (pestañas, pasos). */
export const swap: Variants = {
  hidden: { opacity: 0, y: distance.sm },
  show: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
  exit: { opacity: 0, y: -distance.sm, transition: { duration: duration.fast, ease: ease.inOut } },
};
