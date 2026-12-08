import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from '@/shared/api/api-client';
import type { PublicUser } from '@/shared/interfaces/public-user.interface';
import { EXPIRED_SESSION_PATH } from '../policies/session-route.policy';
import { authedRequest } from './authed-api.service';

/**
 * Capa de acceso a datos de la sesión: quién es la persona, según la API.
 * Sin sesión válida (o cuenta desactivada) manda a Entrar. Llámala dentro de
 * un <Suspense> (lee cookies).
 *
 * Va envuelta en cache() de React: el layout (menú lateral, menú de abajo y
 * cuenta) y la página la piden por separado, pero en cada petición solo se hace
 * un GET /me y todos reciben la misma respuesta. No se guarda entre peticiones,
 * así que un cambio de rol o una cuenta desactivada se notan en la siguiente.
 */
export const getCurrentUser = cache(async (): Promise<PublicUser> => {
  try {
    const { user } = await authedRequest<{ user: PublicUser }>('/me');
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) redirect(EXPIRED_SESSION_PATH);
    throw error;
  }
});
