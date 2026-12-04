import { steps } from '../content';
import { container, figures, lede } from '../ui';
import { MaskedLines, Reveal, RevealGroup, RevealItem } from './reveal';

/**
 * Cómo empiezas: lo que necesitas y los cuatro pasos hasta el primer aviso de pago, en una
 * fila con su línea encima, que se dibuja al bajar.
 */
export function Steps() {
  return (
    <section id="empezar" aria-labelledby="empezar-h" className="border-t border-line py-20 md:py-24 lg:py-28">
      <div className={container}>
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <MaskedLines
            id="empezar-h"
            className="font-brand text-[clamp(2.25rem,4.6vw,3.875rem)] font-semibold leading-[1.02] tracking-[-0.04em] lg:col-span-7"
            lines={['De cero a tu', 'primer cobro', 'en una tarde']}
          />
          <Reveal className="lg:col-span-5">
            <p className={lede}>{steps.lede}</p>
          </Reveal>
        </div>

        <RevealGroup as="ol" className="mt-14 grid gap-10 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-8" gap={0.12}>
          {steps.items.map((item, i) => (
            <RevealItem as="li" key={item.title} className="relative pt-6">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line" />
              <span aria-hidden="true" className="step-line absolute left-0 top-0 h-px w-full origin-left bg-pine" />
              <span className={`${figures} text-[0.8125rem] text-pine`}>{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 text-[1.125rem] font-semibold tracking-[-0.015em]">{item.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{item.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
