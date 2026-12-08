/**
 * Cliente del backend del plugin "CoDi con pey para WooCommerce", con el
 * código de solo lectura de una tienda. Solo hace GET: no puede crear ni
 * cambiar cobros de la tienda.
 */

export interface StoreQr {
  id: string;
  orderId: string;
  amount: string;
  /** Unix, segundos. */
  expiresAt: number;
  qrString: string;
}

export class OnlineStoreError extends Error {
  constructor(
    message: string,
    /** 401: el código ya no sirve (la tienda lo revocó o generó otro). */
    readonly status: number,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 8_000;
export const LINK_CODE = /^lk_[a-f0-9]{16}\.[A-Za-z0-9_-]{20,}$/;

export class OnlineStoreClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async store(token: string): Promise<{ storeId: string; name: string }> {
    return this.get(token, '/stores/me');
  }

  async activeQrs(token: string): Promise<StoreQr[]> {
    const body = await this.get<{ charges: StoreQr[] }>(
      token,
      '/charges?status=pending&method=qr&limit=50',
    );
    return (body.charges ?? []).filter((c) => typeof c.qrString === 'string');
  }

  private async get<T>(token: string, path: string): Promise<T> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.baseUrl}${path}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new OnlineStoreError(
        'No pudimos conectar con la tienda en línea',
        503,
      );
    }
    if (response.status === 401)
      throw new OnlineStoreError('El código de la tienda ya no es válido', 401);
    if (!response.ok)
      throw new OnlineStoreError(
        'La tienda en línea respondió con un error',
        502,
      );
    return (await response.json()) as T;
  }
}
