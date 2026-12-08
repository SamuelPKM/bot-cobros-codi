import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/features/auth/constants/session.constants';
import { sessionRoute } from '@/features/auth/policies/session-route.policy';

/** Con sesión, el inicio y Entrar llevan al panel; sin sesión, el panel lleva a Entrar. */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const route = sessionRoute(pathname, searchParams, request.cookies.get(SESSION_COOKIE)?.value);
  if (route.action === 'redirect') return NextResponse.redirect(new URL(route.to, request.url));
  if (route.action === 'clear') {
    const response = NextResponse.redirect(new URL('/entrar', request.url));
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/', '/entrar', '/registro', '/panel/:path*'] };
