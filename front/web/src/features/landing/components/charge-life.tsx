import { chargeLife } from '../content';
import { container, lede } from '../ui';
import { ChargeLifeStory } from './charge-life-story';
import { MaskedLines, Reveal } from './reveal';

/**
 * La vida de un cobro, justo después de la portada: el mismo corte de pelo de $150 que se
 * escribe en el celular de arriba, ahora paso a paso. El celular de la portada cae sobre el
 * principio de esta banda (por eso el aire de arriba es más alto en el celular).
 */
export function ChargeLife() {
  return (
    <section id="vida" aria-labelledby="vida-h" className="bg-band pb-20 pt-[27rem] md:pt-[28rem] lg:pb-28 lg:pt-28">
      <div className={container}>
        <div className="lg:max-w-[34rem]">
          <MaskedLines
            id="vida-h"
            className="font-brand text-[clamp(2.5rem,5.6vw,4.75rem)] font-semibold leading-[0.98] tracking-[-0.045em]"
            lines={['La vida', 'de un cobro']}
          />
          <Reveal className="mt-5">
            <p className={lede}>{chargeLife.lede}</p>
          </Reveal>
        </div>
        <div className="mt-10 lg:mt-16">
          <ChargeLifeStory />
        </div>
      </div>
    </section>
  );
}
