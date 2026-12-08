import { OnlineStoreClient } from '../../src/modules/online-store/services/online-store-client';
import type { StoreQr } from '../../src/modules/online-store/services/online-store-client';

/**
 * Backend del plugin de WooCommerce simulado: un solo código válido, el nombre
 * de la tienda y sus QR pendientes. Guarda cada llamada.
 */
export class FakeOnlineStore {
  validToken = `lk_0123456789abcdef.${'a'.repeat(43)}`;
  name = 'Tienda Demo';
  qrs: StoreQr[] = [];
  down = false;
  calls: { path: string; token: string }[] = [];

  readonly client = new OnlineStoreClient('https://tienda.test', (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    const url = new URL(String(input));
    const token = String(
      new Headers(init?.headers).get('authorization'),
    ).replace('Bearer ', '');
    this.calls.push({ path: url.pathname + url.search, token });
    if (this.down) throw new TypeError('fetch failed');
    if (token !== this.validToken)
      return Response.json({ error: {} }, { status: 401 });
    if (url.pathname === '/stores/me')
      return Response.json({ storeId: '0123456789abcdef', name: this.name });
    if (url.pathname === '/charges')
      return Response.json({ charges: this.qrs });
    return Response.json({}, { status: 404 });
  }) as typeof fetch);

  reset(): void {
    this.validToken = `lk_0123456789abcdef.${'a'.repeat(43)}`;
    this.qrs = [];
    this.down = false;
    this.calls.length = 0;
  }
}
