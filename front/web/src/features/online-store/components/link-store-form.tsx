'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { secondaryButton } from '@/shared/ui/styles';
import { linkOnlineStore, type LinkStoreState } from '../actions/online-store.action';

/** Pegar el código de la tienda. Si ya está conectada, sirve para cambiar a otra tienda. */
export function LinkStoreForm({ linked }: { linked: boolean }) {
  const [state, action, pending] = useActionState<LinkStoreState, FormData>(linkOnlineStore, {});
  return (
    <form action={action} className="flex max-w-xl flex-col gap-2" noValidate>
      <label htmlFor="online-store-code" className="text-sm font-medium text-zinc-800">
        {linked ? 'Conectar otra tienda (código nuevo)' : 'Código de tu tienda'}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="online-store-code"
          name="code"
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="lk_…"
          aria-invalid={state.fieldErrors?.code ? true : undefined}
          aria-describedby={state.fieldErrors?.code ? 'online-store-code-error' : undefined}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
        />
        <button type="submit" className={secondaryButton} disabled={pending}>
          {pending ? 'Conectando…' : 'Conectar'}
        </button>
      </div>
      {state.fieldErrors?.code && (
        <p id="online-store-code-error" className="text-sm text-red-700">
          {state.fieldErrors.code}
        </p>
      )}
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
    </form>
  );
}
