'use client';

import { useActionState, useMemo, useState } from 'react';
import { fieldError, fieldHint, input, label, primaryButton } from '@/features/landing/styles';
import { issueInvoice, type IssueInvoiceState } from '../actions/issue-invoice.action';
import type { InvoiceField, InvoicingCatalogs } from '../interfaces/invoice-portal.interface';
import { cleanTaxId, personaOf, taxSystemsFor, usesFor } from '../policies/invoice-form.policy';
import { InvoiceReady } from './invoice-ready';

const initialState: IssueInvoiceState = {};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} className={fieldError}>
      {message}
    </span>
  );
}

/**
 * Datos fiscales del cliente. Al escribir el RFC se sabe si es persona física o
 * moral, y las listas muestran solo los regímenes y usos que el SAT permite.
 */
export function InvoiceForm({ code, catalogs }: { code: string; catalogs: InvoicingCatalogs }) {
  const action = useMemo(() => issueInvoice.bind(null, code), [code]);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [taxId, setTaxId] = useState(state.values?.taxId ?? '');
  const [taxSystem, setTaxSystem] = useState(state.values?.taxSystem ?? '');
  const [use, setUse] = useState(state.values?.use ?? '');

  if (state.invoice)
    return (
      <InvoiceReady
        code={code}
        invoice={state.invoice}
        alreadyInvoiced={state.alreadyInvoiced}
        email={state.alreadyInvoiced ? undefined : state.values?.email}
      />
    );

  const persona = personaOf(taxId);
  const systems = taxSystemsFor(catalogs, persona);
  const selectedSystem = systems.some((t) => t.code === taxSystem) ? taxSystem : '';
  const uses = usesFor(catalogs, selectedSystem);
  const selectedUse = uses.some((u) => u.code === use) ? use : '';
  const errors = state.fieldErrors ?? {};
  const describedBy = (name: InvoiceField) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form action={formAction} noValidate className="grid gap-5">
      <label className={label}>
        RFC
        <input
          id="invoice-taxId"
          name="taxId"
          value={taxId}
          onChange={(event) => setTaxId(cleanTaxId(event.target.value))}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={13}
          placeholder="PELA800101AB1"
          aria-invalid={Boolean(errors.taxId)}
          aria-describedby={describedBy('taxId') ?? 'taxId-hint'}
          className={`${input} font-figures uppercase tracking-[0.06em]`}
        />
        <span id="taxId-hint" className={fieldHint}>
          {persona === 'fisica'
            ? 'Persona física (13 caracteres).'
            : persona === 'moral'
              ? 'Persona moral (12 caracteres).'
              : '13 caracteres si eres persona física, 12 si es una empresa.'}
        </span>
        <FieldError id="taxId-error" message={errors.taxId} />
      </label>

      <label className={label}>
        Nombre o razón social
        <input
          id="invoice-legalName"
          name="legalName"
          defaultValue={state.values?.legalName}
          autoComplete="name"
          placeholder="Como aparece en tu constancia de situación fiscal"
          aria-invalid={Boolean(errors.legalName)}
          aria-describedby={describedBy('legalName')}
          className={input}
        />
        <FieldError id="legalName-error" message={errors.legalName} />
      </label>

      <label className={label}>
        Régimen fiscal
        <select
          id="invoice-taxSystem"
          name="taxSystem"
          value={selectedSystem}
          onChange={(event) => setTaxSystem(event.target.value)}
          disabled={!persona}
          aria-invalid={Boolean(errors.taxSystem)}
          aria-describedby={describedBy('taxSystem')}
          className={input}
        >
          <option value="">{persona ? 'Elige tu régimen' : 'Primero escribe tu RFC'}</option>
          {systems.map((t) => (
            <option key={t.code} value={t.code}>
              {t.code} · {t.name}
            </option>
          ))}
        </select>
        <FieldError id="taxSystem-error" message={errors.taxSystem} />
      </label>

      <label className={label}>
        Uso de la factura
        <select
          id="invoice-use"
          name="use"
          value={selectedUse}
          onChange={(event) => setUse(event.target.value)}
          disabled={!selectedSystem}
          aria-invalid={Boolean(errors.use)}
          aria-describedby={describedBy('use')}
          className={input}
        >
          <option value="">{selectedSystem ? 'Elige el uso' : 'Primero elige tu régimen'}</option>
          {uses.map((u) => (
            <option key={u.code} value={u.code}>
              {u.code} · {u.name}
            </option>
          ))}
        </select>
        <FieldError id="use-error" message={errors.use} />
      </label>

      <div className="grid gap-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <label className={label}>
          Código postal
          <input
            id="invoice-zip"
            name="zip"
            defaultValue={state.values?.zip}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            placeholder="44940"
            aria-invalid={Boolean(errors.zip)}
            aria-describedby={describedBy('zip')}
            className={`${input} font-figures tabular-nums`}
          />
          <FieldError id="zip-error" message={errors.zip} />
        </label>
        <label className={label}>
          Correo
          <input
            id="invoice-email"
            name="email"
            type="email"
            defaultValue={state.values?.email}
            autoComplete="email"
            placeholder="tu@correo.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describedBy('email') ?? 'email-hint'}
            className={input}
          />
          <span id="email-hint" className={fieldHint}>
            Ahí te mandamos el PDF y el XML.
          </span>
          <FieldError id="email-error" message={errors.email} />
        </label>
      </div>

      {state.formError ? (
        <p role="alert" className="rounded-xl border border-expired/40 bg-card p-4 font-semibold text-expired">
          {state.formError}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className={`${primaryButton} justify-self-start disabled:opacity-60`}>
        {pending ? 'Generando tu factura…' : 'Generar factura'}
      </button>
    </form>
  );
}
