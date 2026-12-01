'use server';

import { refresh } from 'next/cache';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError } from '@/shared/api/api-client';
import { UNEXPECTED_ERROR, field, type FormState } from '@/shared/forms/form-state.type';
import type { GenerateGlobalResponse } from '../interfaces/global-invoice.interface';

export type GenerateGlobalState = FormState<'date'>;

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Genera la factura global de un día (un solo intento; también sirve para reintentar una fallida). */
export async function generateGlobal(
  _previous: GenerateGlobalState,
  form: FormData,
): Promise<GenerateGlobalState> {
  const date = field(form, 'date');
  if (!DATE.test(date)) return { fieldErrors: { date: 'Elige el día.' }, values: { date } };

  let result: GenerateGlobalResponse;
  try {
    result = await authedRequest<GenerateGlobalResponse>('/businesses/me/invoicing/globals', {
      method: 'POST',
      body: { date },
    });
  } catch (error) {
    // La lista puede haber cambiado aunque el intento falle.
    refresh();
    return {
      formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR,
      values: { date },
    };
  }
  refresh();
  return { notice: result.message ?? 'Listo, la factura global quedó en proceso.' };
}
