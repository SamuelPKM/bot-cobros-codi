'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { primaryButton } from '@/shared/ui/styles';
import { generateGlobal, type GenerateGlobalState } from '../actions/generate-global.action';

const initialState: GenerateGlobalState = {};

/** Genera la global de un día que ya terminó. `maxDate`: ayer en la Ciudad de México. */
export function GenerateGlobalForm({ maxDate }: { maxDate: string }) {
  const [state, formAction, pending] = useActionState(generateGlobal, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-2 text-sm" noValidate>
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-medium text-zinc-800">Día</span>
          <input
            type="date"
            name="date"
            max={maxDate}
            defaultValue={state.values?.date}
            required
            aria-invalid={state.fieldErrors?.date ? true : undefined}
            className="rounded-md border border-zinc-300 px-2 py-1.5"
          />
        </label>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? 'Generando…' : 'Generar'}
        </button>
      </div>
      {state.fieldErrors?.date && <p className="text-red-700">{state.fieldErrors.date}</p>}
    </form>
  );
}
