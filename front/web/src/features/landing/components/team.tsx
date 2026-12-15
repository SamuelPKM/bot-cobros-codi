import { siteDomain, team } from '../content';
import { container, lede } from '../ui';
import { BrowserFrame } from './browser-frame';
import { PhoneFrame } from './phone-frame';
import { MaskedLines, Reveal, RevealGroup, RevealItem } from './reveal';
import { AppScreen, Shot, shots } from './shot';
import { TeamCut } from './team-cut';
import { TIPS_ENABLED } from '@/shared/config/features';

/**
 * Tu equipo y tu corte. Arriba, a lo ancho, el panel real de Equipo (roles y topes) con la
 * lista de cobros de la app encima; abajo, en dos columnas, lo que puedes hacer y el corte
 * del día que se imprime.
 */
export function Team() {
  return (
    <section id="equipo" aria-labelledby="equipo-h" className="overflow-x-clip bg-band py-20 md:py-24 lg:py-28">
      <div className={container}>
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <MaskedLines
            id="equipo-h"
            className="font-brand text-[clamp(2.25rem,4.6vw,3.875rem)] font-semibold leading-[1.02] tracking-[-0.04em] lg:col-span-7"
            lines={['Tú ves todo;', 'cada vendedor, lo suyo']}
          />
          <Reveal className="lg:col-span-5">
            <p className={lede}>{team.text}</p>
          </Reveal>
        </div>

        <div className="relative mt-12 pr-[18%] sm:pr-[14%] lg:mt-14 lg:pr-[12%]">
          <Reveal>
            <BrowserFrame
              url={`${siteDomain}/equipo`}
              label="El panel web de Cóbrale, página Equipo: Ana Ramírez como administradora, Luis Herrera y Karla Méndez como vendedores con su tope por cobro, e invitación con una liga que dura 7 días."
            >
              <Shot shot={shots.panelEquipo} crop={{ x: 0, y: 0, width: 2880, height: 1180 }} sizes="(min-width: 1280px) 1000px, 88vw" />
            </BrowserFrame>
          </Reveal>
          <Reveal className="absolute -bottom-10 right-0 w-[32%] max-w-[15rem] lg:-bottom-16 lg:w-[22%]" delay={0.15}>
            <PhoneFrame label={`La lista de cobros en la app de Cóbrale: pagados, uno pendiente y uno vencido, con quién lo cobró${TIPS_ENABLED ? ' y la propina' : ''}.`}>
              <AppScreen shot={shots.appCobros} sizes="(min-width: 1024px) 240px, 32vw" />
            </PhoneFrame>
          </Reveal>
        </div>

        <div className="mt-24 grid gap-14 lg:mt-28 lg:grid-cols-12 lg:gap-12">
          <RevealGroup as="dl" className="grid content-start gap-x-6 gap-y-8 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1" gap={0.07}>
            {team.names.map((item) => (
              <RevealItem key={item.name} className="border-t border-line pt-5">
                <dt className="text-[1.125rem] font-semibold">{item.name}</dt>
                <dd className="mt-1 text-muted">{item.line}</dd>
              </RevealItem>
            ))}
          </RevealGroup>
          <div className="lg:col-span-6 lg:col-start-7">
            <TeamCut />
          </div>
        </div>
      </div>
    </section>
  );
}
