import { defaultIncludes, mainAction, routes, type Plan } from '../content';
import { PendingNote } from './pending-note';

interface PricingProps {
  plan: Plan | null;
  showPending: boolean;
}

/**
 * Precio. Sin plan en content.ts, en producción no se muestra (y la barra quita "Precio");
 * en desarrollo aparece el aviso de pendiente.
 */
export function Pricing({ plan, showPending }: PricingProps) {
  if (!plan && !showPending) return null;
  const includes = plan?.includes ?? defaultIncludes;

  return (
    <section className="section" id="precio" aria-labelledby="precio-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-4">
            <h2 id="precio-h">Precio</h2>
            <p className="t-lead muted">Todo Cóbrale en un solo plan, para todo tu equipo.</p>
            <ul className="stack-2">
              {includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="span-5 start-7">
            {plan ? (
              <article className="card card--plan is-featured m-nolift">
                <h3>{plan.name}</h3>
                <p className="t-stat">{plan.price}</p>
                <p className="muted">{plan.period}</p>
                {plan.conditions && <p>{plan.conditions}</p>}
                <a className="btn btn--primary" href={routes.register}>
                  {mainAction}
                </a>
              </article>
            ) : (
              <PendingNote>falta el precio en content.ts (pricing). En producción esta sección no se muestra.</PendingNote>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
