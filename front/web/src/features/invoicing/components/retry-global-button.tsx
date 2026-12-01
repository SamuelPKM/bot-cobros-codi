'use client';

import { useActionState } from 'react';
import { secondaryButton } from '@/shared/ui/styles';
import { generateGlobal, type GenerateGlobalState } from '../actions/generate-global.action';

const initialState: GenerateGlobalState = {};

/** Vuelve a generar la global de un día que falló (un clic, un intento). */
export function RetryGlobalButton({ date }: { date: string }) {
  const [state, formAction, pending] = useActionState(generateGlobal, initialState);
  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="date" value={date} />
      <button type="submit" disabled={pending} className={`${secondaryButton} !px-3 !py-1 text-xs`}>
        {pending ? 'Reintentando…' : 'Reintentar'}
      </button>
      {state.formError && (
        <p role="alert" className="text-xs text-red-800">
          {state.formError}
        </p>
      )}
    </form>
  );
}
