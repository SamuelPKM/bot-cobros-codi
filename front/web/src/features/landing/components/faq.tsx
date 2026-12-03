import { faqs } from '../content';
import { wrap } from '../styles';
import { RichText } from './rich-text';
import { SectionHead } from './section-head';

/** Preguntas frecuentes con <details>: abren sin JavaScript. */
export function Faq() {
  return (
    <section id="preguntas" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead label="Preguntas frecuentes" title="Lo que nos preguntan antes de empezar." />
        <div className="faq max-w-[48rem] border-t border-line">
          {faqs.map((faq) => (
            <details key={faq.question} className="border-b border-line">
              <summary className="flex cursor-pointer justify-between gap-4 py-6 font-display text-lg font-bold leading-snug tracking-[-0.01em]">
                {faq.question}
              </summary>
              <p className="max-w-[40rem] pb-6 text-muted">
                <RichText text={faq.answer} />
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
