import { audience } from '../content';
import { wrap } from '../styles';
import { SectionHead } from './section-head';

/** Para quién es: tres oficios con un monto típico. */
export function Audience() {
  return (
    <section id="para-quien" className="pb-14 pt-8 md:pb-20">
      <div className={wrap}>
        <SectionHead label={audience.eyebrow} title={audience.title} lede={audience.lede} />
        <div className="grid gap-6 md:grid-cols-3">
          {audience.trades.map((item) => (
            <article key={item.trade} className="grid min-w-0 content-start gap-2 border-t border-line pt-4">
              <span className="font-tech text-xs font-semibold uppercase tracking-[0.1em] text-muted">{item.trade}</span>
              <span className="font-display text-[2rem] font-bold leading-none tracking-[-0.03em] tabular-nums">
                {item.amount}
              </span>
              <p className="text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
