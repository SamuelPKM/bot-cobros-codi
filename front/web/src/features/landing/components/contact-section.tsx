import type { ReactNode } from 'react';
import type { Contact } from '../content';
import { card, iconBox, wrap } from '../styles';
import { CopyTextButton } from './copy-text-button';
import { ChannelGlyph, MailIcon } from './icons';
import { PendingNote } from './pending-note';
import { SectionHead } from './section-head';

function Item({ icon, label, value, copyLabel }: { icon: ReactNode; label: string; value: string; copyLabel: string }) {
  return (
    <div className={`${card} grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-6`}>
      <span className={iconBox}>{icon}</span>
      <div>
        <small className="block text-[0.8125rem] text-muted">{label}</small>
        <span className="text-[1.0625rem] font-semibold [overflow-wrap:anywhere] select-all">{value}</span>
      </div>
      <div className="col-start-2">
        <CopyTextButton text={value} label={copyLabel} />
      </div>
    </div>
  );
}

/**
 * Contacto. El número y el correo se muestran como texto con botón de copiar: los
 * enlaces mailto: y de WhatsApp no le funcionan a todos.
 */
export function ContactSection({ contact, showPending }: { contact: Contact | null; showPending: boolean }) {
  const hasData = Boolean(contact?.whatsapp || contact?.email);
  if (!hasData && !showPending) return null;
  return (
    <section id="contacto" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead
          label="Contacto"
          title="¿Tienes dudas antes de registrarte?"
          lede="Escríbenos y te ayudamos a conectar tu cuenta de pey o a hacer tu primer cobro."
        />
        {hasData ? (
          <div className="grid gap-4 md:grid-cols-2">
            {contact?.whatsapp ? (
              <Item
                icon={<ChannelGlyph icon="whatsapp" />}
                label="WhatsApp"
                value={contact.whatsapp}
                copyLabel="Copiar número"
              />
            ) : null}
            {contact?.email ? (
              <Item icon={<MailIcon />} label="Correo" value={contact.email} copyLabel="Copiar correo" />
            ) : null}
          </div>
        ) : (
          <PendingNote>Llena `contact` en src/features/landing/content.ts con el WhatsApp y el correo de contacto.</PendingNote>
        )}
      </div>
    </section>
  );
}
