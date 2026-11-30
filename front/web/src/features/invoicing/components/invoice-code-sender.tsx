'use client';

import { useActionState, useState } from 'react';
import { formatPhone } from '@/shared/format/format';
import { FormAlert } from '@/shared/ui/form-alert';
import { primaryButton, secondaryButton } from '@/shared/ui/styles';
import { TextField } from '@/shared/ui/text-field';
import { sendInvoiceCode, type SendInvoiceState } from '../actions/send-invoice-code.action';
import type { InvoiceChannel, InvoiceDelivery } from '../interfaces/invoice-delivery.interface';
import { deliveryLine } from '../policies/invoice-delivery.policy';

const initialState: SendInvoiceState = {};

interface Props {
  chargeId: number;
  payerPhone: string | null;
  deliveries: InvoiceDelivery[];
}

/** Manda el código de factura al cliente: formulario en línea por WhatsApp o correo. */
export function InvoiceCodeSender({ chargeId, payerPhone, deliveries }: Props) {
  const [channel, setChannel] = useState<InvoiceChannel | null>(null);
  const [state, formAction, pending] = useActionState(
    async (previous: SendInvoiceState, form: FormData) => {
      const next = await sendInvoiceCode(previous, form);
      if (next.sent || next.fallbackUrl) setChannel(null);
      return next;
    },
    initialState,
  );
  const sentDeliveries = deliveries.filter((d) => d.sent);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondaryButton} onClick={() => setChannel('whatsapp')}>
          Mandar por WhatsApp
        </button>
        <button type="button" className={secondaryButton} onClick={() => setChannel('email')}>
          Mandar por correo
        </button>
      </div>

      {channel && (
        <form action={formAction} className="flex flex-col gap-2" noValidate>
          <input type="hidden" name="chargeId" value={chargeId} />
          <input type="hidden" name="channel" value={channel} />
          <FormAlert message={state.formError} />
          {channel === 'whatsapp' ? (
            <TextField
              key="whatsapp"
              label="Celular del cliente"
              name="to"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="55 1234 5678"
              defaultValue={state.values?.to ?? (payerPhone ? formatPhone(payerPhone) : '')}
              error={state.fieldErrors?.to}
              required
            />
          ) : (
            <TextField
              key="email"
              label="Correo del cliente"
              name="to"
              type="email"
              autoComplete="off"
              placeholder="cliente@correo.com"
              defaultValue={state.values?.to}
              error={state.fieldErrors?.to}
              required
            />
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? 'Enviando…' : 'Enviar'}
            </button>
            <button type="button" className={secondaryButton} onClick={() => setChannel(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {state.notice && (
        <p role="status" className="text-sm font-medium text-emerald-800">
          {state.notice}
        </p>
      )}
      {state.fallbackUrl && (
        <div role="status" className="flex flex-col items-start gap-2 text-sm text-zinc-700">
          <p>WhatsApp automático aún no está activo. Ábrelo tú para mandarlo:</p>
          <a
            href={state.fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={primaryButton}
          >
            Abrir WhatsApp
          </a>
        </div>
      )}

      {sentDeliveries.length > 0 && (
        <p className="text-xs text-zinc-600">
          {deliveryLine(sentDeliveries[0])}
          {sentDeliveries.length > 1 ? ` y ${sentDeliveries.length - 1} más` : ''}
        </p>
      )}
    </div>
  );
}
