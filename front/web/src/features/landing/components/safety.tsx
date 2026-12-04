import { safety } from '../content';
import { container, figures } from '../ui';
import { KeyIcon, UsersIcon } from './icons';
import { Reveal, RevealGroup, RevealItem } from './reveal';
import { ScrollWords } from './scroll-words';

const factIcons = [KeyIcon, UsersIcon];

/**
 * Tu dinero y la seguridad: una sola idea grande en la banda oscura. La frase se enciende al
 * bajar; debajo, los cuatro estados de un cobro como una tira, y dos hechos.
 */
export function Safety() {
  return (
    <section id="seguridad" aria-labelledby="seguridad-h" className="bg-deep py-24 text-on-deep md:py-28 lg:py-36">
      <div className={container}>
        <ScrollWords
          id="seguridad-h"
          text={`${safety.title}.`}
          className="max-w-[14ch] font-brand text-[clamp(3rem,9.5vw,8.75rem)] font-semibold leading-[0.92] tracking-[-0.055em]"
        />
        <Reveal className="mt-8 max-w-[32rem]">
          <p className="text-[1.125rem] leading-relaxed text-on-deep-muted">{safety.lede}</p>
        </Reveal>

        <RevealGroup as="ol" className="mt-16 grid border-t border-on-deep/20 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4" gap={0.12}>
          {safety.steps.map((step, i) => (
            <RevealItem
              as="li"
              key={step.id}
              className="border-b border-on-deep/20 py-7 sm:pr-8 lg:border-b-0 lg:border-r lg:px-7 lg:first:pl-0 lg:last:border-r-0"
            >
              <span className="flex items-center gap-3">
                <span className={`${figures} text-[0.875rem] text-on-deep-muted`}>{String(i + 1).padStart(2, '0')}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${
                    step.id === 'falla' ? 'bg-[#facc15]/15 text-[#fde68a]' : step.id === 'pagado' ? 'bg-lime-dot text-[#0f241d]' : 'bg-on-deep/10 text-on-deep'
                  }`}
                >
                  {step.label}
                </span>
              </span>
              <h3 className="mt-5 text-[1.1875rem] font-semibold leading-snug tracking-[-0.015em]">{step.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-on-deep-muted">{step.text}</p>
            </RevealItem>
          ))}
        </RevealGroup>

        <ul className="mt-12 grid gap-8 md:grid-cols-2 lg:mt-16">
          {safety.facts.map((fact, i) => {
            const Icon = factIcons[i];
            return (
              <li key={fact.title} className="flex gap-4">
                <span className="grid size-11 flex-none place-items-center rounded-full border border-on-deep/20 text-lime-dot">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">{fact.title}</span>
                  <span className="mt-1 block text-on-deep-muted">{fact.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
