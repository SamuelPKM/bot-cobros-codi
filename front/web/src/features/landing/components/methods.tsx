import { methods } from '../content';
import { card, h3, iconBox, wrap } from '../styles';
import { MethodGlyph } from './icons';
import { SectionHead } from './section-head';

/** Push, QR y liga como plan A, B y C del mismo cobro. */
export function Methods() {
  return (
    <section id="metodos" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead label={methods.eyebrow} title={methods.title} lede={methods.lede} />
        <div className="grid gap-4 md:grid-cols-3">
          {methods.items.map((item, index) => (
            <article
              key={item.plan}
              className={`${card} grid content-start gap-3 p-6 ${index === 0 ? 'border-pine ring-1 ring-pine ring-inset' : ''}`}
            >
              <span className="font-tech text-xs font-semibold uppercase tracking-[0.1em] text-muted">{item.plan}</span>
              <span className={iconBox}>
                <MethodGlyph icon={item.icon} />
              </span>
              <h3 className={h3}>{item.title}</h3>
              <p className="text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
