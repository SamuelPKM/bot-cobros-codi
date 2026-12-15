// Clases de Tailwind de la página de inicio. Los colores (`paper`, `ink`, `pine`...) cambian
// solos con el tema; colores y letras (`font-brand`, `font-figures`) están en globals.css.
// Los botones del resto de la web están en shared/ui/styles.ts, con la misma forma.

/** Contenedor de cada sección: 76rem de ancho, con margen que respeta la muesca del celular. */
export const container =
  'mx-auto w-full max-w-[76rem] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:pl-[max(2rem,env(safe-area-inset-left))] md:pr-[max(2rem,env(safe-area-inset-right))]';

/** Aire vertical de una sección. */
export const sectionY = 'py-20 md:py-24 lg:py-28';

/** Títulos. */
export const display =
  'font-brand text-[clamp(2.75rem,7.4vw,6.25rem)] font-semibold leading-[0.94] tracking-[-0.05em] text-balance';
export const h2 = 'font-brand text-[clamp(2.125rem,4.6vw,3.875rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance';
export const h3 = 'font-brand text-[1.25rem] font-semibold leading-snug tracking-[-0.015em]';
export const lede = 'max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted text-pretty md:text-[1.1875rem]';

/** Números, claves y comandos. */
export const figures = 'font-figures tabular-nums tracking-[-0.01em]';

const button =
  'group/btn relative inline-flex min-h-12 whitespace-nowrap items-center justify-center gap-2.5 rounded-full px-6 text-[0.9875rem] font-semibold leading-none transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-out-soft active:scale-[0.97] motion-reduce:transition-none';

export const buttonPrimary = `${button} bg-pine text-paper shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_24px_-12px_rgb(4_120_87/0.7)] hover:-translate-y-px hover:shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_16px_30px_-14px_rgb(4_120_87/0.75)]`;
export const buttonGhost = `${button} border border-line bg-card text-ink hover:-translate-y-px hover:border-ink/40`;
/** Sobre la banda oscura del cierre: lima, para que destaque en los dos temas. */
export const buttonOnDeep = `${button} bg-lime-dot text-[#0f241d] hover:-translate-y-px hover:bg-[#d4f78a]`;
export const buttonOnDeepGhost = `${button} border border-on-deep/25 text-on-deep hover:-translate-y-px hover:border-on-deep/60`;

/** Flecha que avanza al pasar el cursor por su botón. */
export const buttonArrow = 'size-4 transition-transform duration-200 ease-out-soft group-hover/btn:translate-x-0.5 motion-reduce:transition-none';

/** Una pantalla de producto: clara en los dos temas, como se ve en un celular. */
export const screen =
  'rounded-[20px] bg-white text-[#16181a] shadow-[0_0_0_1px_rgb(15_36_29/0.07),0_30px_60px_-30px_rgb(15_36_29/0.45),0_10px_20px_-14px_rgb(15_36_29/0.25)]';
