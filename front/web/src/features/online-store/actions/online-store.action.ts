'use server';

import { refresh } from 'next/cache';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import { ApiError } from '@/shared/api/api-client';
import { field, type FormState, UNEXPECTED_ERROR } from '@/shared/forms/form-state.type';

export type LinkStoreState = FormState<'code'>;

/** Conecta la tienda en línea con el código de solo lectura que genera el plugin. */
export async function linkOnlineStore(_prev: LinkStoreState, form: FormData): Promise<LinkStoreState> {
  const code = field(form, 'code');
  if (!code) return { fieldErrors: { code: 'Pega el código que te dio tu tienda.' } };
  try {
    await authedRequest('/online-store', { method: 'PUT', body: { code } });
  } catch (error) {
    // El código no se regresa en values: es una credencial.
    return { formError: error instanceof ApiError ? error.message : UNEXPECTED_ERROR };
  }
  refresh();
  return { notice: 'Listo: tu tienda quedó conectada.' };
}

export async function unlinkOnlineStore(): Promise<void> {
  await authedRequest('/online-store', { method: 'DELETE' });
  refresh();
}
