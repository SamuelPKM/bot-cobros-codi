'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { primaryButton } from '@/shared/ui/styles';
import { TextField } from '@/shared/ui/text-field';
import { registerBusiness, type RegisterState } from '../actions/register.action';
import { BUSINESS_TYPE_OPTIONS } from '../constants/business-type.constants';

const initialState: RegisterState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerBusiness, initialState);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormAlert message={state.formError} />
      <TextField
        label="Nombre del negocio"
        name="businessName"
        maxLength={30}
        defaultValue={values.businessName}
        error={errors.businessName}
        required
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-ink">Giro del negocio</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {BUSINESS_TYPE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer flex-col gap-0.5 rounded-2xl border border-line bg-card p-3.5 transition hover:border-ink/30 hover:bg-band has-[:checked]:border-pine has-[:checked]:bg-pine-soft has-[:checked]:ring-1 has-[:checked]:ring-pine has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pine"
            >
              <input
                type="radio"
                name="businessType"
                value={option.value}
                defaultChecked={values.businessType === option.value}
                className="sr-only"
              />
              <span className="font-semibold text-ink">{option.label}</span>
              <span className="text-[0.8125rem] text-muted">{option.hint}</span>
            </label>
          ))}
        </div>
        {errors.businessType && <p className="text-sm text-expired">{errors.businessType}</p>}
      </fieldset>
      <TextField
        label="Tu nombre"
        name="adminName"
        autoComplete="name"
        maxLength={80}
        defaultValue={values.adminName}
        error={errors.adminName}
        required
      />
      <TextField
        label="Usuario"
        name="username"
        autoComplete="username"
        maxLength={30}
        defaultValue={values.username}
        error={errors.username}
        required
      />
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={200}
        error={errors.password}
        required
      />
      <div className="flex flex-col gap-1">
        <TextField
          label="API key de pey"
          name="peyApiKey"
          type="password"
          autoComplete="off"
          spellCheck={false}
          error={errors.peyApiKey}
          required
        />
        <p className="text-sm text-muted">
          La creas en{' '}
          <a
            href="https://portal.pey.mx"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-pine underline underline-offset-4"
          >
            portal.pey.mx
          </a>{' '}
          → Desarrollador → Crear API Key. Los pagos llegan a la
          cuenta de esa API key; la guardamos cifrada y nunca se vuelve a mostrar.
        </p>
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>
    </form>
  );
}
