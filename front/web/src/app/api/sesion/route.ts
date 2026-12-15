import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/features/auth/constants/session.constants';
import { hasLiveSession } from '@/features/auth/policies/session-route.policy';

/**
 * ¿Hay sesión en este navegador? Lo pregunta la barra de la página de inicio para ofrecer
 * "Ir a mi panel" en lugar de Entrar. La cookie es httpOnly (el JavaScript no la ve) y la
 * página de inicio es estática, por eso se pregunta aquí. Solo dice sí o no: nada del token.
 */
export function GET(request: NextRequest): NextResponse {
  const signedIn = hasLiveSession(request.cookies.get(SESSION_COOKIE)?.value);
  return NextResponse.json({ signedIn }, { headers: { 'Cache-Control': 'private, no-store' } });
}
