import { methods } from '../content';
import { h2, h3, lede, wrap } from '../styles';
import { MethodGlyph } from './icons';

/**
 * Push, QR y liga como plan A, B y C del mismo cobro. Van como una cadena (no como
 * tarjetas iguales) porque el orden es el mensaje: si falla uno, sigue el siguiente.
 */
export function Methods() {
  return (
    <section id="metodos" className="border-y border-line bg-band">
      <div className={`${wrap} grid gap-10 py-14 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16`}>
        <div className="grid content-start gap-4 lg:sticky lg:top-28 lg:self-start">
          <h2 className={h2}>{methods.title}</h2>
          <p className={lede}>{methods.lede}</p>
        </div>

        <ol className="grid">
          {methods.items.map((item, index) => {
            const [plan, name] = item.plan.split(' · ');
            const letter = plan.replace('Plan ', '');
            const first = index === 0;
            const last = index === methods.items.length - 1;
            return (
              <li key={item.plan} className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0">
                {last ? null : (
                  <span aria-hidden="true" className="absolute bottom-0 left-[1.75rem] top-14 w-px bg-pine/30" />
                )}
                <span
                  aria-hidden="true"
                  className={`grid size-14 place-items-center rounded-full font-display text-2xl font-extrabold ${
                    first ? 'bg-pine text-paper' : 'border-[1.5px] border-pine/40 bg-paper text-pine'
                  }`}
                >
                  {letter}
                </span>
                <div className="grid min-w-0 content-start gap-2 pt-2">
                  <h3 className={h3}>
                    <span className="sr-only">{item.plan}: </span>
                    {item.title}
                  </h3>
                  <p className="max-w-[34rem] text-muted">{item.text}</p>
                  <p aria-hidden="true" className="mt-1 flex items-center gap-2 text-sm font-semibold text-pine">
                    <MethodGlyph icon={item.icon} />
                    {plan} · {name}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
