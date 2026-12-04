import Link from 'next/link';
import { demoAction, hero, mainAction, routes } from '../content';
import { container, display, buttonArrow, buttonGhost, buttonPrimary, lede } from '../ui';
import { HeroPhone } from './hero-phone';
import { ArrowRightIcon } from './icons';
import { MaskedLines, RevealGroup, RevealItem } from './reveal';

/**
 * La portada, asimétrica: la promesa a la izquierda y, a la derecha, el celular con el chat
 * real escribiéndose solo (hero-phone.tsx). El celular se sale por abajo y cae sobre "La
 * vida de un cobro", que sigue la misma conversación paso a paso.
 */
export function Hero() {
  return (
    <section id="inicio" aria-labelledby="inicio-h" className="relative z-10 overflow-x-clip pt-10 md:pt-16 lg:pt-14">
      <div className={`${container} grid gap-x-10 gap-y-14 lg:grid-cols-12`}>
        <div className="lg:col-span-7 lg:pb-24 lg:pt-6">
          <MaskedLines
            as="h1"
            id="inicio-h"
            onLoad
            className={display}
            lines={[
              'Cobra con',
              'un mensaje.',
              <span key="2" className="text-pine">
                Te pagan desde
              </span>,
              <span key="3" className="text-pine">
                su banco.
              </span>,
            ]}
          />

          <RevealGroup className="mt-8 grid gap-8" delay={0.55} gap={0.1}>
            <RevealItem as="p" className={lede}>
              {hero.lede}
            </RevealItem>
            <RevealItem className="flex flex-wrap gap-3">
              <Link href={routes.register} className={buttonPrimary}>
                {mainAction}
                <ArrowRightIcon className={buttonArrow} />
              </Link>
              <Link href={routes.demo} className={buttonGhost}>
                {demoAction}
              </Link>
            </RevealItem>
            <RevealItem as="p" className="text-[0.9375rem] text-muted">
              {hero.demoNote}
            </RevealItem>
          </RevealGroup>
        </div>

        {/* El celular arriba, para que el comprobante que sale por debajo se vea en la primera pantalla; en celular cae sobre la siguiente sección. */}
        <div className="-mb-40 lg:col-span-5 lg:mb-0">
          <HeroPhone />
        </div>
      </div>
    </section>
  );
}
