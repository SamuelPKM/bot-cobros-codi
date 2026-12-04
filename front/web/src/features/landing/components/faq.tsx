import { faqHead, faqs, type Contact } from '../content';
import { PendingNote } from './pending-note';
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

/**
 * Preguntas frecuentes (faq del kit): el título y el contacto a la izquierda, las
 * respuestas abiertas a la derecha, sin acordeón.
 */
export function Faq({ contact, showPending }: FaqProps) {
  return (
    <section className="section section--faq" id="preguntas" aria-labelledby="preguntas-h">
      <div className="wrap">
        <div className="grid">
          <div className="span-5 stack-4">
            <h2 id="preguntas-h">{faqHead.title}</h2>
            <p className="t-lead muted">{faqHead.lede}</p>
            {contact?.whatsapp && (
              <p>
                <a className="link" href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer">
                  Escríbenos por WhatsApp al {contact.whatsapp}
                </a>
              </p>
            )}
            {contact?.email && (
              <p>
                <a className="link" href={`mailto:${contact.email}`}>
                  Escríbenos a {contact.email}
                </a>
              </p>
            )}
            {!contact && showPending && <PendingNote>falta el WhatsApp o el correo de contacto en content.ts.</PendingNote>}
          </div>
          <div className="faq span-6 start-7">
            {faqs.map((faq) => (
              <div key={faq.question} className="faq__item">
                <h3>{faq.question}</h3>
                <p>
                  <RichText text={faq.answer} linkClassName="link" />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
