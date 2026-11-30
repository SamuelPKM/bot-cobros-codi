'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { SelectField } from '@/shared/ui/select-field';
import { secondaryButton } from '@/shared/ui/styles';
import { TextField } from '@/shared/ui/text-field';
import { saveLegal, type LegalState } from '../actions/invoicing.actions';
import { TAX_SYSTEMS } from '../constants/tax-systems.constants';
import type { InvoicingSettings } from '../interfaces/invoicing-settings.interface';

const initialState: LegalState = {};

const TAX_SYSTEM_OPTIONS = [
  { value: '', label: 'Elige tu régimen' },
  ...TAX_SYSTEMS.map((t) => ({ value: t.code, label: `${t.code} · ${t.name}` })),
];

/** Datos fiscales del negocio: nombre, RFC, régimen y código postal. */
export function InvoicingLegalForm({ legal }: { legal: InvoicingSettings['legal'] }) {
  const [state, formAction, pending] = useActionState(saveLegal, initialState);
  const v = (name: keyof NonNullable<InvoicingSettings['legal']>) =>
    state.values?.[name] ?? legal?.[name] ?? '';

  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <TextField
        label="Nombre o razón social"
        name="legalName"
        autoComplete="off"
        defaultValue={v('legalName')}
        error={state.fieldErrors?.legalName}
      />
      <p className="-mt-2 text-sm text-zinc-600">
        Exactamente como aparece en tu Constancia de Situación Fiscal, sin «S.A. de C.V.»
      </p>
      <TextField
        label="RFC"
        name="taxId"
        autoComplete="off"
        spellCheck={false}
        className="uppercase"
        defaultValue={v('taxId')}
        error={state.fieldErrors?.taxId}
      />
      <SelectField
        label="Régimen fiscal"
        name="taxSystem"
        options={TAX_SYSTEM_OPTIONS}
        defaultValue={v('taxSystem')}
        error={state.fieldErrors?.taxSystem}
      />
      <TextField
        label="Código postal fiscal"
        name="zip"
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        defaultValue={v('zip')}
        error={state.fieldErrors?.zip}
      />
      <div>
        <button type="submit" disabled={pending} className={secondaryButton}>
          {pending ? 'Guardando…' : 'Guardar datos'}
        </button>
      </div>
    </form>
  );
}
