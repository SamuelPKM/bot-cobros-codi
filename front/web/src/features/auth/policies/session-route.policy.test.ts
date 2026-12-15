import { describe, expect, it } from 'vitest';
import { hasLiveSession, sessionRoute } from './session-route.policy';

const now = new Date('2026-12-07T12:00:00Z');
const jwt = (exp: number) =>
  `h.${Buffer.from(JSON.stringify({ sub: 1, exp })).toString('base64url')}.firma`;
const vigente = jwt(now.getTime() / 1000 + 3600);
const vencido = jwt(now.getTime() / 1000 - 60);
const route = (path: string, token?: string, query = '') =>
  sessionRoute(path, new URLSearchParams(query), token, now);

describe('sessionRoute', () => {
  it('con sesión, Entrar y Registro llevan al panel', () => {
    for (const path of ['/entrar', '/registro'])
      expect(route(path, vigente)).toEqual({ action: 'redirect', to: '/panel' });
  });

  it('con sesión, la página de inicio se puede ver', () => {
    expect(route('/', vigente)).toEqual({ action: 'next' });
  });

  it('sin sesión, el panel y sus pantallas llevan a Entrar', () => {
    expect(route('/panel')).toEqual({ action: 'redirect', to: '/entrar' });
    expect(route('/panel/cobros/3')).toEqual({ action: 'redirect', to: '/entrar' });
  });

  it('un token vencido cuenta como sin sesión', () => {
    expect(route('/', vencido)).toEqual({ action: 'next' });
    expect(route('/panel', vencido)).toEqual({ action: 'redirect', to: '/entrar' });
  });

  it('cada quien en su lugar pasa directo', () => {
    expect(route('/', undefined)).toEqual({ action: 'next' });
    expect(route('/entrar', undefined)).toEqual({ action: 'next' });
    expect(route('/panel/ajustes', vigente)).toEqual({ action: 'next' });
    expect(route('/privacidad', vigente)).toEqual({ action: 'next' });
    expect(route('/panelito', undefined)).toEqual({ action: 'next' });
  });

  it('hasLiveSession: solo con un token que no ha vencido', () => {
    expect(hasLiveSession(vigente, now)).toBe(true);
    expect(hasLiveSession(vencido, now)).toBe(false);
    expect(hasLiveSession(undefined, now)).toBe(false);
  });

  it('si la API rechazó el token: se borra la cookie y se queda en Entrar (sin vuelta infinita)', () => {
    expect(route('/entrar', vigente, 'vencida=1')).toEqual({ action: 'clear' });
    expect(route('/entrar', undefined, 'vencida=1')).toEqual({ action: 'next' });
  });
});
