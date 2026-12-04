import { faqHead, faqs, type Contact } from '../content';
import { container, h2, lede, sectionY } from '../ui';
import { FaqAccordion } from './faq-accordion';
import { PendingNote } from './pending-note';
import { MaskedLines, Reveal } from './reveal';
import { RichText } from './rich-text';

interface FaqProps {
  contact: Contact | null;
  showPending: boolean;
}

/** Solo dígitos, con lada de México, para la liga de WhatsApp. */
function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}`;
}

const contactLink = 'font-semibold text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine';

/** Preguntas frecuentes: el título y el contacto a la izquierda, las respuestas en acordeón. */
export function Faq({ contact, showPending }: FaqProps) {
  return (
    <section id="preguntas" aria-labelledby="preguntas-h" className={sectionY}>
      <div className={`${container} grid gap-12 lg:grid-cols-12`}>
        <div className="lg:col-span-4">
          <MaskedLines id="preguntas-h" className={h2} lines={[faqHead.title]} />
          <Reveal className="mt-6 grid gap-4">
            <p className={lede}>{faqHead.lede}</p>
            {contact?.whatsapp && (
              <p>
                <a className={contactLink} href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer">
                  Escríbenos por WhatsApp al {contact.whatsapp}
                </a>
              </p>
            )}
            {contact?.email && (
              <p>
                <a className={contactLink} href={`mailto:${contact.email}`}>
                  Escríbenos a {contact.email}
                </a>
              </p>
            )}
            {!contact && showPending && <PendingNote>falta el WhatsApp o el correo de contacto en content.ts.</PendingNote>}
          </Reveal>
        </div>
        <Reveal className="lg:col-span-8">
          <FaqAccordion
            items={faqs.map((faq) => ({
              question: faq.question,
              answer: <RichText text={faq.answer} linkClassName={contactLink} />,
            }))}
          />
        </Reveal>
      </div>
    </section>
  );
}
