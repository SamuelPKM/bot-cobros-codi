import type { PublicCharge } from '@/features/charges/interfaces/public-charge.interface';

/** Un QR de Cóbrale que todavía se puede pagar. */
export interface ActiveQr {
  charge: PublicCharge;
  qr: { qrString: string; expiresAt: string };
}

/** Un QR de la tienda en línea que todavía se puede pagar. */
export interface StoreQr {
  id: string;
  orderId: string;
  amount: number;
  expiresAt: string;
  qrString: string;
}

export interface OnlineStoreQrs {
  storeName: string;
  /** false: la tienda revocó el código y hay que conectarla otra vez. */
  reachable: boolean;
  qrs: StoreQr[];
}
