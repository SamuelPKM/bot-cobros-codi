'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { secondaryButton } from '@/shared/ui/styles';
import { replySupportMessage, type SupportFormState } from '../actions/support.action';

/** El equipo de soporte contesta un mensaje del buzón. */
export function ReplyForm({ id, current }: { id: number; current: string | null }) {
  const [state, action, pending] = useActionState<SupportFormState, FormData>(replySupportMessage.bind(null, id), {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-700">
        {current ? 'Cambiar la respuesta' : 'Respuesta'}
        <textarea
          name="message"
          rows={3}
          defaultValue={state.values?.message ?? current ?? ''}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
      </label>
      {state.fieldErrors?.message && <p className="text-sm text-red-700">{state.fieldErrors.message}</p>}
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <button type="submit" className={`${secondaryButton} self-start`} disabled={pending}>
        {pending ? 'Enviando…' : 'Contestar'}
      </button>
    </form>
  );
}
