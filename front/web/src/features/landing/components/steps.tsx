import { steps } from '../content';
import { container, lede } from '../ui';
import { MaskedLines, Reveal } from './reveal';
import { StepsTrack } from './steps-track';

/**
 * Cómo empiezas: lo que necesitas y los cuatro pasos hasta el primer aviso de pago, como
 * línea de tiempo con una escena animada por paso (steps-track.tsx).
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

        <StepsTrack />
      </div>
    </section>
  );
}
