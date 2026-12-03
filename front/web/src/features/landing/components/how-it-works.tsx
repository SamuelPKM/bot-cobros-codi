import { steps } from '../content';
import { h3, section, wrap } from '../styles';
import { SectionHead } from './section-head';

/** Cómo funciona, en cuatro pasos (el orden importa, por eso van numerados). */
export function HowItWorks() {
  return (
    <section id="como-funciona" className="border-y border-line bg-band">
      <div className={`${wrap} ${section}`}>
        <SectionHead label={steps.eyebrow} title={steps.title} lede={steps.lede} />
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.items.map((item, index) => (
            <li key={item.title} className="grid min-w-0 content-start gap-3 border-t-2 border-pine pt-4">
              <span className="font-tech text-sm font-semibold text-pine">{String(index + 1).padStart(2, '0')}</span>
              <h3 className={h3}>{item.title}</h3>
              <p className="text-[0.975rem] text-muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
