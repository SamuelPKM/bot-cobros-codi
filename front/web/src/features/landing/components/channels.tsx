import { channels } from '../content';
import { container, lede } from '../ui';
import { ChannelsStage } from './channels-stage';
import { MaskedLines, Reveal, RevealGroup, RevealItem } from './reveal';

/**
 * Desde donde ya estás: a lo ancho, WhatsApp, el panel web y la app con capturas reales
 * (channels-stage.tsx), y arriba qué hace cada uno.
 */
export function Channels() {
  return (
    <section id="canales" aria-labelledby="canales-h" className="overflow-x-clip py-20 md:py-24 lg:py-28">
      <div className={container}>
        <div className="mx-auto max-w-[46rem] text-center">
          <MaskedLines
            id="canales-h"
            className="font-brand text-[clamp(2.25rem,4.6vw,3.875rem)] font-semibold leading-[1.02] tracking-[-0.04em]"
            lines={['Cobra desde WhatsApp,', 'la app o la web']}
          />
          <Reveal className="mt-5">
            <p className={`${lede} mx-auto`}>{channels.lede}</p>
          </Reveal>
        </div>

        <div className="mt-12 lg:mt-16">
          <ChannelsStage />
        </div>

        <RevealGroup as="dl" className="mt-14 grid gap-8 md:grid-cols-3 lg:mt-16" gap={0.1}>
          {channels.tabs.map((tab) => (
            <RevealItem key={tab.id} className="border-t border-line pt-5">
              <dt className="text-[1.125rem] font-semibold">{tab.label}</dt>
              <dd className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{tab.text}</dd>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
