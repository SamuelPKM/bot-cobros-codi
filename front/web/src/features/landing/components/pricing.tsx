import Link from 'next/link';
import { defaultIncludes, mainAction, routes, type Plan } from '../content';
import { buttonArrow, buttonPrimary, container, figures, h2, sectionY } from '../ui';
import { ArrowRightIcon, CheckIcon } from './icons';
import { PendingNote } from './pending-note';
import { Reveal } from './reveal';

interface PricingProps {
  plan: Plan | null;
  showPending: boolean;
}

/**
 * Precio. Sin plan en content.ts, en producción no se muestra (y el menú quita "Precio");
 * en desarrollo aparece el aviso de pendiente.
 */
export function Pricing({ plan, showPending }: PricingProps) {
  if (!plan && !showPending) return null;
  const includes = plan?.includes ?? defaultIncludes;

  return (
    <section id="precio" aria-labelledby="precio-h" className={`${sectionY} border-t border-line`}>
      <div className={`${container} grid gap-12 lg:grid-cols-12`}>
        <Reveal className="lg:col-span-5">
          <h2 id="precio-h" className={h2}>
            Precio
          </h2>
          <p className="mt-5 text-[1.0625rem] text-muted">Todo Cóbrale en un solo plan, para todo tu equipo.</p>
          <ul className="mt-8 grid gap-3">
            {includes.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-pine-soft text-pine">
                  <CheckIcon className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal className="lg:col-span-6 lg:col-start-7">
          {plan ? (
            <article className="rounded-[28px] border border-line bg-card p-8 md:p-10">
              <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
              <p className={`${figures} mt-4 text-[clamp(3rem,6vw,4.5rem)] leading-none`}>{plan.price}</p>
              <p className="mt-2 text-muted">{plan.period}</p>
              {plan.conditions && <p className="mt-6">{plan.conditions}</p>}
              <Link href={routes.register} className={`${buttonPrimary} mt-8`}>
                {mainAction}
                <ArrowRightIcon className={buttonArrow} />
              </Link>
            </article>
          ) : (
            <PendingNote>falta el precio en content.ts (pricing). En producción esta sección no se muestra.</PendingNote>
          )}
        </Reveal>
      </div>
    </section>
  );
}
