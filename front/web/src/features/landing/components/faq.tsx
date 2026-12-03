import { faqs } from '../content';
import { h2, wrap } from '../styles';
import { RichText } from './rich-text';

/** Preguntas frecuentes con <details>: abren sin JavaScript. El título acompaña al bajar. */
export function Faq() {
  return (
    <section id="preguntas" className="border-t border-line bg-band">
      <div className={`${wrap} grid gap-10 py-14 md:py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16`}>
        <h2 className={`${h2} lg:sticky lg:top-28 lg:self-start`}>Lo que nos preguntan antes de empezar.</h2>
        <div className="faq border-t border-line">
          {faqs.map((faq) => (
            <details key={faq.question} className="border-b border-line">
              <summary className="flex cursor-pointer items-start justify-between gap-6 py-5 font-display text-lg font-bold leading-snug tracking-[-0.01em] hover:text-pine">
                {faq.question}
                <svg
                  aria-hidden="true"
                  className="faq-icon mt-1 size-5 flex-none text-pine"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M10 4v12M4 10h12" />
                </svg>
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
