// Clases de Tailwind compartidas, para que botones y enlaces se vean igual en toda la web.
// Usan los colores de Cóbrale (`pine`, `ink`, `line`...; ver globals.css), los mismos de la
// landing, y cambian solos con el tema.

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 font-semibold leading-none transition-[transform,background-color,border-color,color,box-shadow,filter] duration-200 ease-out-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none';

export const primaryButton = `${button} bg-pine text-paper shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_24px_-14px_rgb(4_120_87/0.7)] hover:-translate-y-px hover:brightness-110`;

export const secondaryButton = `${button} border border-line bg-card text-ink hover:-translate-y-px hover:border-ink/40`;

/** Enlace dentro de un texto. */
export const textLink = 'font-semibold text-pine underline-offset-4 hover:underline';
