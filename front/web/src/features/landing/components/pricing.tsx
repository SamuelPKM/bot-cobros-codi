import Link from 'next/link';
import { defaultIncludes, routes, type Plan } from '../content';
import { h3, primaryButton, wrap } from '../styles';
import { CheckIcon } from './icons';
import { PendingNote } from './pending-note';
import { SectionHead } from './section-head';

/**
 * Precio. Con `plan` en `null` la sección no se muestra en producción; en desarrollo
 * muestra lo que falta llenar en content.ts.
 */
export function Pricing({ plan, showPending }: { plan: Plan | null; showPending: boolean }) {
  if (!plan && !showPending) return null;
  return (
    <section id="precio" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead label="Precio" title="Un precio claro, sin letras chiquitas." />
        <div className="grid items-start gap-4 md:grid-cols-2">
          {plan ? (
            <article className="grid min-w-0 gap-4 rounded-[14px] border border-pine bg-card p-6 ring-1 ring-pine ring-inset md:p-8">
              <span className="font-tech text-xs font-semibold uppercase tracking-[0.1em] text-muted">{plan.name}</span>
              <p className="font-display text-[clamp(2.25rem,5vw,3.25rem)] font-extrabold leading-none tracking-[-0.03em]">
                {plan.price}
                <small className="ml-2 font-text text-base font-medium tracking-normal text-muted">{plan.period}</small>
              </p>
              <ul className="grid gap-2">
                {plan.includes.map((item) => (
                  <li key={item} className="grid grid-cols-[22px_minmax(0,1fr)] gap-2">
                    <span className="mt-1 text-pine">
                      <CheckIcon size={18} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link href={routes.register} className={primaryButton}>
                Registrar mi negocio
              </Link>
            </article>
          ) : (
            <PendingNote>
              {`Llena \`pricing\` en src/features/landing/content.ts: nombre del plan, precio, periodo y lo que incluye (por ejemplo: ${defaultIncludes.join(', ')}).`}
            </PendingNote>
          )}
          <div className="grid gap-4 text-muted">
            <h3 className={`${h3} text-ink`}>Qué pagas y a quién</h3>
            <p>El precio de Cóbrale cubre el uso de la app, la web y WhatsApp para todo tu equipo.</p>
            <p>
              Los pagos de tus clientes llegan directo a tu cuenta de pey. Si pey cobra algo por operación, eso depende
              de tu contrato con pey, no de Cóbrale.
            </p>
            {plan?.conditions ? <p>{plan.conditions}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
