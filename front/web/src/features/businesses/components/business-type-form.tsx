'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { SelectField } from '@/shared/ui/select-field';
import { secondaryButton } from '@/shared/ui/styles';
import { updateBusiness, type BusinessSettingsState } from '../actions/update-business.action';
import { BUSINESS_TYPE_OPTIONS, type BusinessType } from '../constants/business-type.constants';
import { TIPS_ENABLED } from '@/shared/config/features';

const initialState: BusinessSettingsState = {};

/** El giro del negocio (solo admin): decide, por ejemplo, si se cobra propina. */
export function BusinessTypeForm({ businessType }: { businessType: BusinessType }) {
  const [state, formAction, pending] = useActionState(updateBusiness, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-2" noValidate>
      <input type="hidden" name="section" value="businessType" />
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <SelectField
        label="Giro del negocio"
        name="businessType"
        defaultValue={businessType}
        options={BUSINESS_TYPE_OPTIONS.map(({ value, label }) => ({ value, label }))}
        error={state.fieldErrors?.businessType}
      />
      {TIPS_ENABLED && <p className="text-sm text-zinc-600">Solo los restaurantes cobran propina.</p>}
      <div>
        <button type="submit" disabled={pending} className={secondaryButton}>
          {pending ? 'Guardando…' : 'Guardar giro'}
        </button>
      </div>
    </form>
  );
}
