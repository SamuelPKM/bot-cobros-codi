'use client';

import { useRef, useState } from 'react';
import type { SupportTopic } from '../interfaces/help.interface';
import type { AssistantScript } from '../policies/assistant-script.policy';
import { Assistant } from './assistant';
import { SupportForm } from './support-form';

/**
 * El asistente y el buzón juntos: cuando el asistente no resuelve algo, abre el
 * buzón con el tema ya elegido.
 */
export function HelpDesk({ script }: { script: AssistantScript }) {
  const [topic, setTopic] = useState<SupportTopic | undefined>();
  const [formKey, setFormKey] = useState(0);
  const mailbox = useRef<HTMLDivElement>(null);

  const openMailbox = (chosen: SupportTopic) => {
    setTopic(chosen);
    setFormKey((k) => k + 1);
    requestAnimationFrame(() => {
      mailbox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      mailbox.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Assistant script={script} onMailbox={openMailbox} />
      <div ref={mailbox} id="buzon" className="scroll-mt-6">
        <SupportForm key={formKey} defaultTopic={topic} />
      </div>
    </div>
  );
}
