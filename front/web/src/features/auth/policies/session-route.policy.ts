import { HOME_AFTER_LOGIN } from '../constants/session.constants';
import { secondsUntilExpiry } from './token-expiry.policy';

/** Llega aquí cuando la API rechazó el token: el proxy borra la cookie y deja pasar a Entrar. */
export const EXPIRED_SESSION_PATH = '/entrar?vencida=1';

/** Páginas para quien todavía no entra: con sesión no tiene caso verlas. */
const GUEST_ONLY = new Set(['/', '/entrar', '/registro']);

export type SessionRoute =
  | { action: 'next' }
  | { action: 'redirect'; to: string }
  /** Cookie que la API ya rechazó: se borra y se muestra Entrar. */
  | { action: 'clear' };

/**
 * Revisión rápida (sin llamar a la API) de a dónde va cada quien, como en las
 * redes sociales: con sesión, el inicio y Entrar llevan directo al panel; sin
 * sesión, el panel lleva a Entrar. La API sigue validando el token en cada
 * petición; esto solo ahorra pasar por una página que no le toca.
 */
export function sessionRoute(
  path: string,
  search: URLSearchParams,
  token: string | undefined,
  now = new Date(),
): SessionRoute {
  if (path === '/entrar' && search.has('vencida')) return token ? { action: 'clear' } : { action: 'next' };
  const signedIn = Boolean(token) && secondsUntilExpiry(token!, now) !== 0;
  if (signedIn && GUEST_ONLY.has(path)) return { action: 'redirect', to: HOME_AFTER_LOGIN };
  if (!signedIn && (path === '/panel' || path.startsWith('/panel/'))) return { action: 'redirect', to: '/entrar' };
  return { action: 'next' };
}
