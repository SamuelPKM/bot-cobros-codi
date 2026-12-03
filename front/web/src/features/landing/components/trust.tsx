import { trust } from '../content';
import { card, h3, wrap } from '../styles';
import { SectionHead } from './section-head';

/** Por qué confiar: no cobra dos veces, verifica con pey y cifra las llaves. */
export function Trust() {
  return (
    <section id="confianza" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead label={trust.eyebrow} title={trust.title} />
        <div className="grid gap-4 md:grid-cols-2">
          <article className="grid min-w-0 content-start gap-3 rounded-[14px] bg-lime-soft p-6 md:row-span-2">
            <h3 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-[1.05] tracking-[-0.025em] text-balance">
              {trust.main.title}
            </h3>
            <p className="max-w-[30rem]">{trust.main.text}</p>
          </article>
          {trust.others.map((item) => (
            <article key={item.title} className={`${card} grid content-start gap-3 p-6`}>
              <h3 className={h3}>{item.title}</h3>
              <p className="text-muted">{item.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
