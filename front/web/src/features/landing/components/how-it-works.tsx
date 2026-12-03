import { steps } from '../content';
import { h2, wrap } from '../styles';

/**
 * Cómo funciona, en cuatro pasos (el orden importa, por eso van numerados). Va sobre la
 * banda oscura: es el punto alto a media página.
 */
export function HowItWorks() {
  return (
    <section id="como-funciona" className="bg-deep text-on-deep">
      <div className={`${wrap} py-16 md:py-28`}>
        <div className="mb-12 grid gap-4 md:mb-16">
          <h2 className={h2}>{steps.title}</h2>
          <p className="max-w-[38rem] text-lg text-on-deep-muted">{steps.lede}</p>
        </div>
        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.items.map((item, index) => (
            <li key={item.title} className="step-in grid min-w-0 content-start gap-3 border-t border-on-deep/20 pt-5">
              <span
                aria-hidden="true"
                className="font-display text-[clamp(3rem,6vw,4.5rem)] font-extrabold leading-none tracking-[-0.04em] text-lime-dot tabular-nums"
              >
                {index + 1}
              </span>
              <h3 className="font-display text-xl font-bold leading-tight tracking-[-0.01em] text-balance">
                {item.title}
              </h3>
              <p className="text-[0.975rem] text-on-deep-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
