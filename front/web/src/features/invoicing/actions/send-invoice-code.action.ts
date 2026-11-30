'use server';

import { refresh } from 'next/cache';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError } from '@/shared/api/api-client';
import { UNEXPECTED_ERROR, field, type FormState } from '@/shared/forms/form-state.type';
import { parseInvoiceDelivery } from '../policies/invoice-delivery.policy';

export type SendInvoiceState = FormState<'to'> & {
  /** Se mandó solo, sin que la persona haga nada más. */
  sent?: boolean;
  /** Liga de WhatsApp para mandarlo a mano cuando el automático no está activo. */
  fallbackUrl?: string;
};

interface SendResponse {
  delivery: { to: string; sent: boolean; fallbackUrl?: string };
}

/** Manda el código de factura al cliente por WhatsApp o correo (un solo intento). */
export async function sendInvoiceCode(
  _previous: SendInvoiceState,
  form: FormData,
): Promise<SendInvoiceState> {
  const chargeId = Number(form.get('chargeId'));
  if (!Number.isInteger(chargeId) || chargeId <= 0) return { formError: UNEXPECTED_ERROR };

  const parsed = parseInvoiceDelivery(form);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values: { to: field(form, 'to') } };

  let delivery: SendResponse['delivery'];
  try {
    ({ delivery } = await authedRequest<SendResponse>(`/charges/${chargeId}/invoice-code/send`, {
      method: 'POST',
      body: parsed.data,
    }));
  } catch (error) {
    return {
      formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR,
      values: { to: field(form, 'to') },
    };
  }
  refresh();
  if (delivery.sent) return { sent: true, notice: `Listo, se lo mandamos a ${delivery.to}.` };
  if (delivery.fallbackUrl) return { fallbackUrl: delivery.fallbackUrl };
  return { formError: UNEXPECTED_ERROR };
}
