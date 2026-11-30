'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/shared/ui/form-alert';
import { FormNotice } from '@/shared/ui/form-notice';
import { secondaryButton } from '@/shared/ui/styles';
import { TextField } from '@/shared/ui/text-field';
import { saveProduct, type ProductState } from '../actions/invoicing.actions';
import type { InvoicingSettings } from '../interfaces/invoicing-settings.interface';

const initialState: ProductState = {};

const rates = [
  { value: '0.16', label: '16%' },
  { value: '0', label: '0%' },
];

/** Qué se factura: descripción, clave del SAT e IVA. */
export function InvoicingProductForm({ invoicing }: { invoicing: InvoicingSettings }) {
  const [state, formAction, pending] = useActionState(saveProduct, initialState);
  const product = invoicing.product;
  return (
    <form action={formAction} className="flex flex-col gap-3" noValidate>
      <FormAlert message={state.formError} />
      <FormNotice message={state.notice} />
      <TextField
        label="Descripción en la factura"
        name="productDescription"
        autoComplete="off"
        defaultValue={product.productDescription}
        error={state.fieldErrors?.productDescription}
      />
      <p className="-mt-2 text-sm text-zinc-600">Ej. Consumo de alimentos</p>
      <TextField
        label="Clave de producto del SAT"
        name="productKey"
        inputMode="numeric"
        autoComplete="off"
        defaultValue={product.productKey}
        error={state.fieldErrors?.productKey}
      />
      <p className="-mt-2 text-sm text-zinc-600">
        8 dígitos. Para restaurantes suele ser 90101501.
      </p>
      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium text-zinc-800">IVA</legend>
        <div className="flex gap-6">
          {rates.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-zinc-900">
              <input
                type="radio"
                name="taxRate"
                value={o.value}
                defaultChecked={Number(o.value) === product.taxRate}
              />
              {o.label}
            </label>
          ))}
        </div>
        {state.fieldErrors?.taxRate && (
          <p className="text-sm text-red-700">{state.fieldErrors.taxRate}</p>
        )}
      </fieldset>
      <div>
        <button type="submit" disabled={pending} className={secondaryButton}>
          {pending ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
