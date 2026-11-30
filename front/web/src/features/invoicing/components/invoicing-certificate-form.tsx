'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { secondaryButton } from '@/shared/ui/styles';
import { TextField } from '@/shared/ui/text-field';
import { uploadCertificate, type CertificateState } from '../actions/invoicing.actions';

const initialState: CertificateState = {};

/** Sube el CSD (.cer, .key y contraseña). Nunca se rellena. */
export function InvoicingCertificateForm({ disabled }: { disabled: boolean }) {
  const [state, formAction, pending] = useActionState(uploadCertificate, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <TextField
        label="Archivo .cer"
        name="cer"
        type="file"
        accept=".cer"
        disabled={disabled}
        error={state.fieldErrors?.cer}
      />
      <TextField
        label="Archivo .key"
        name="key"
        type="file"
        accept=".key"
        disabled={disabled}
        error={state.fieldErrors?.key}
      />
      <TextField
        label="Contraseña de la llave privada"
        name="password"
        type="password"
        autoComplete="off"
        disabled={disabled}
        error={state.fieldErrors?.password}
      />
      <div>
        <button type="submit" disabled={disabled || pending} className={secondaryButton}>
          {pending ? 'Subiendo…' : 'Subir certificado'}
        </button>
      </div>
    </form>
  );
}
