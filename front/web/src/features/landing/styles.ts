// Clases de Tailwind que se repiten en la landing. Los colores (`paper`, `ink`, `pine`...)
// cambian solos con el tema: ver src/features/landing/landing.css.

/** Contenedor centrado con margen lateral (respeta la muesca del celular). */
export const wrap =
  'mx-auto w-full max-w-[72rem] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:pl-[max(1.5rem,env(safe-area-inset-left))] md:pr-[max(1.5rem,env(safe-area-inset-right))]';

/** Espacio vertical de una sección. */
export const section = 'py-14 md:py-20';

export const h2 = 'font-display text-[clamp(2rem,4.2vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.02em] text-balance';

export const h3 = 'font-display text-xl font-bold leading-tight tracking-[-0.01em] text-balance';

export const lede = 'max-w-[38rem] text-lg text-muted';

const button =
  'inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] font-semibold leading-none transition active:translate-y-px active:scale-[0.99] motion-reduce:transition-none';

export const primaryButton = `${button} border-transparent bg-pine px-5 py-3.5 text-paper hover:brightness-110`;

export const ghostButton = `${button} border-line bg-card px-5 py-3.5 text-ink hover:border-ink`;

/** Botones sobre la banda oscura (bg-deep): verde lima para que destaque en los dos temas. */
export const deepPrimaryButton = `${button} border-transparent bg-lime-dot px-5 py-3.5 text-[#0f241d] hover:brightness-105`;

export const deepGhostButton = `${button} border-on-deep/30 bg-transparent px-5 py-3.5 text-on-deep hover:border-on-deep`;

export const smallPrimaryButton = `${button} min-h-11 border-transparent bg-pine px-4 py-2.5 text-[0.9375rem] text-paper hover:brightness-110`;

/** Tarjeta con borde. */
export const card = 'min-w-0 rounded-[14px] border border-line bg-card';

/** Campo de formulario (texto o lista). */
export const input =
  'w-full min-w-0 rounded-xl border border-line bg-card px-3.5 py-3 text-base text-ink placeholder:text-muted focus:border-pine focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-expired';

export const label = 'grid gap-1.5 text-[0.9375rem] font-semibold';

export const fieldHint = 'text-sm font-normal text-muted';

export const fieldError = 'text-sm font-semibold text-expired';

/** Cuadro del ícono de una tarjeta. */
export const iconBox = 'grid size-11 place-items-center rounded-xl bg-pine-soft text-pine';
