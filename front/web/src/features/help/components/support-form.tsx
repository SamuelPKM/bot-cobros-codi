'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { primaryButton } from '@/shared/ui/styles';
import { sendPublicSupportMessage, sendSupportMessage, type SupportFormState } from '../actions/support.action';
import { SUPPORT_TOPICS, type SupportTopic } from '../interfaces/help.interface';

const input = 'w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm';

/**
 * Buzón: lo que el asistente no resolvió lo contesta una persona. En el panel
 * ya sabemos quién eres; en la página pública pedimos nombre y correo.
 */
export function SupportForm({
  defaultTopic,
  publicForm = false,
  source = 'web',
}: {
  defaultTopic?: SupportTopic;
  publicForm?: boolean;
  /** Solo en el formulario público: de dónde llega la persona. */
  source?: 'web' | 'plugin';
}) {
  const [state, action, pending] = useActionState<SupportFormState, FormData>(
    publicForm ? sendPublicSupportMessage : sendSupportMessage,
    {},
  );
  const error = (name: 'topic' | 'message' | 'name' | 'email') =>
    state.fieldErrors?.[name] && (
      <p id={`support-${name}-error`} className="text-sm text-red-700">
        {state.fieldErrors[name]}
      </p>
    );
  const described = (name: 'topic' | 'message' | 'name' | 'email') =>
    state.fieldErrors?.[name] ? { 'aria-invalid': true, 'aria-describedby': `support-${name}-error` } : {};

  return (
    <section aria-labelledby="mailbox-title" className="flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-zinc-200/80">
      <div>
        <h2 id="mailbox-title" className="text-base font-semibold text-zinc-900">
          Buzón de ayuda
        </h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          ¿No se resolvió con el asistente? Escríbenos y te contesta una persona del equipo.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-3" noValidate>
        {!publicForm && <input type="hidden" name="page" value="/panel/ayuda" />}
        {publicForm && (
          <>
            <input type="hidden" name="source" value={source} />
            {/* Trampa para bots: oculta para las personas. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <label className="flex flex-col gap-1 text-sm font-medium text-zinc-800">
              Tu nombre
              <input name="name" autoComplete="name" defaultValue={state.values?.name} className={input} {...described('name')} />
            </label>
            {error('name')}
            <label className="flex flex-col gap-1 text-sm font-medium text-zinc-800">
              Tu correo (para contestarte)
              <input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} className={input} {...described('email')} />
            </label>
            {error('email')}
          </>
        )}
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-800">
          ¿De qué se trata?
          <select name="topic" defaultValue={state.values?.topic ?? defaultTopic ?? ''} className={input} {...described('topic')}>
            <option value="" disabled>
              Elige un tema
            </option>
            {Object.entries(SUPPORT_TOPICS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {error('topic')}
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-800">
          Cuéntanos qué pasó
          <textarea
            name="message"
            rows={5}
            maxLength={2000}
            defaultValue={state.values?.message}
            placeholder="Qué intentabas hacer, qué pasó y, si aplica, el número de cobro."
            className={input}
            {...described('message')}
          />
        </label>
        {error('message')}
        <FormAlert message={state.formError} />
        <FormNotice message={state.notice} />
        <button type="submit" className={`${primaryButton} self-start`} disabled={pending}>
          {pending ? 'Enviando…' : 'Enviar mensaje'}
        </button>
      </form>
    </section>
  );
}
