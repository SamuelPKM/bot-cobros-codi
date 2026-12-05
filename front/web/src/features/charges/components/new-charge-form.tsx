"use client";

import { useActionState, useState, type ReactNode } from "react";
import { formatMoney } from "@/shared/format/format";
import { FormAlert } from "@/shared/ui/form-alert";
import { primaryButton } from "@/shared/ui/styles";
import { TextField } from "@/shared/ui/text-field";
import {
  createCharge,
  type NewChargeState,
} from "../actions/create-charge.action";
import { tipPreview, type TipOption } from "../policies/new-charge-form.policy";
import type { ChargeMethod } from "../types/charge.types";
import {
  acceptsTips,
  CHARGE_EXAMPLES,
  type BusinessType,
} from "@/features/businesses/constants/business-type.constants";

const icon = (path: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="h-6 w-6"
  >
    {path}
  </svg>
);

const METHODS: {
  value: ChargeMethod;
  label: string;
  hint: string;
  icon: ReactNode;
}[] = [
  {
    value: "push",
    label: "Push al celular",
    hint: "Le llega la solicitud a la app de su banco.",
    icon: icon(
      <>
        <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
        <path d="M11 18.5h2" />
      </>,
    ),
  },
  {
    value: "qr",
    label: "QR",
    hint: "Tu cliente lo escanea con la app de su banco.",
    icon: icon(
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
        <path d="M13.5 13.5h3v3M20.5 13.5v7h-7v-3" />
      </>,
    ),
  },
  {
    value: "link",
    label: "Liga de pago",
    hint: "Se la mandas por donde quieras. Acepta CoDi y tarjeta.",
    icon: icon(
      <>
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </>,
    ),
  },
];

const TIP_OPTIONS: { value: TipOption; label: string }[] = [
  { value: "none", label: "Sin propina" },
  { value: "10", label: "10%" },
  { value: "15", label: "15%" },
  { value: "20", label: "20%" },
  { value: "custom", label: "Otra" },
];

const NEXT_STEP: Record<ChargeMethod, string> = {
  push: "Tu cliente aprueba el pago en la app de su banco. Si no le llega, en el cobro puedes mostrar un QR o mandar una liga.",
  qr: "Te mostramos el QR en pantalla para que tu cliente lo escanee. Vale 15 minutos.",
  link: "Te damos una liga para copiar y mandarla por WhatsApp o donde quieras.",
};

const section = "rounded-2xl bg-white p-5 ring-1 ring-zinc-200/80 sm:p-6";
const sectionTitle = "mb-4 text-sm font-semibold text-zinc-900";
const initialState: NewChargeState = {};

interface NewChargeFormProps {
  /** Giro del negocio: la propina solo aparece en restaurantes. */
  businessType?: BusinessType;
}

export function NewChargeForm({
  businessType = "restaurante",
}: NewChargeFormProps = {}) {
  const tips = acceptsTips(businessType);
  const example = CHARGE_EXAMPLES[businessType];
  const [state, formAction, pending] = useActionState(
    createCharge,
    initialState,
  );
  const values = state.values ?? {};
  const [method, setMethod] = useState<ChargeMethod>(
    (values.method as ChargeMethod | undefined) ?? "push",
  );
  const [amountText, setAmountText] = useState("");
  const [tipOption, setTipOption] = useState<TipOption>("none");
  const [tipText, setTipText] = useState("");
  const preview = tipPreview(amountText, tipOption, tipText);

  return (
    <form
      action={formAction}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      noValidate
    >
      <div className="flex min-w-0 flex-col gap-6">
        <FormAlert message={state.formError} />

        <fieldset className={section}>
          <legend className="sr-only">¿Cómo cobras?</legend>
          <p aria-hidden="true" className={sectionTitle}>
            ¿Cómo cobras?
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {METHODS.map((option) => (
              <label
                key={option.value}
                className={`relative flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition sm:items-start sm:gap-2 sm:p-4 sm:text-left has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-600 ${
                  method === option.value
                    ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600"
                    : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  value={option.value}
                  // No controlado: React reinicia el formulario tras la acción y vuelve
                  // a este valor, que es el que se envió.
                  defaultChecked={(values.method ?? "push") === option.value}
                  onChange={() => setMethod(option.value)}
                  className="sr-only"
                />
                <span
                  className={
                    method === option.value
                      ? "text-emerald-700"
                      : "text-zinc-500"
                  }
                >
                  {option.icon}
                </span>
                <span className="text-sm font-medium text-zinc-900 sm:text-base">
                  {option.label}
                </span>
                <span className="hidden text-xs leading-snug text-zinc-500 sm:block">
                  {option.hint}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={`${section} flex flex-col gap-5`}>
          <p className={sectionTitle.replace("mb-4 ", "")}>Datos del cobro</p>
          {method === "push" && (
            <TextField
              label="Celular del cliente"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="55 1234 5678"
              defaultValue={values.phone}
              error={state.fieldErrors?.phone}
              required
            />
          )}
          <TextField
            label="Monto (pesos)"
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder={example.amount}
            defaultValue={values.amount}
            onChange={(event) => setAmountText(event.target.value)}
            error={state.fieldErrors?.amount}
            className="text-lg font-semibold tabular-nums"
            required
          />
          {tips && (
            <>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1 text-sm font-medium text-zinc-800">
                  Propina
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Propina"
                  className="flex flex-wrap gap-2 text-sm"
                >
                  {TIP_OPTIONS.map((option) => (
                    <label key={option.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="tipOption"
                        value={option.value}
                        defaultChecked={
                          (values.tipOption || "none") === option.value
                        }
                        onChange={() => setTipOption(option.value)}
                        className="peer sr-only"
                      />
                      <span
                        className={`block rounded-full border px-3.5 py-1.5 font-medium transition peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-600 ${
                          tipOption === option.value
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-zinc-200 text-zinc-700 hover:border-zinc-300"
                        }`}
                      >
                        {option.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {tipOption === "custom" && (
                <TextField
                  label="Propina (pesos)"
                  name="tip"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="10.00"
                  defaultValue={values.tip}
                  onChange={(event) => setTipText(event.target.value)}
                  error={state.fieldErrors?.tip}
                />
              )}
              {state.fieldErrors?.tip && tipOption !== "custom" && (
                <p className="text-sm text-red-700">{state.fieldErrors.tip}</p>
              )}
            </>
          )}
          <TextField
            label="Concepto (opcional)"
            name="concept"
            maxLength={40}
            placeholder={example.concept}
            defaultValue={values.concept}
            error={state.fieldErrors?.concept}
          />
        </div>
      </div>

      {/* Resumen: en pantallas anchas se queda a la vista mientras llenas el formulario. */}
      <aside className={`${section} flex flex-col gap-4 lg:sticky lg:top-10`}>
        <div aria-live="polite">
          <p aria-hidden="true" className="text-sm font-medium text-zinc-500">
            Total
          </p>
          <p
            aria-hidden="true"
            className="text-4xl font-semibold tracking-tight tabular-nums text-zinc-900"
          >
            {formatMoney(preview?.total ?? 0)}
          </p>
          {preview && (
            <>
              <p className="sr-only">
                Total a cobrar: {formatMoney(preview.total)}
              </p>
              {preview.tip > 0 && (
                <p className="mt-1 text-sm text-zinc-500">
                  Cobro {formatMoney(preview.subtotal)} + propina{" "}
                  {formatMoney(preview.tip)}
                </p>
              )}
            </>
          )}
        </div>
        <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600">
          {NEXT_STEP[method]}
        </p>
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} w-full py-3 text-base`}
        >
          {pending ? "Cobrando…" : "Cobrar"}
        </button>
      </aside>
    </form>
  );
}
