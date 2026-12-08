import 'server-only';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import type { OnlineStoreStatus } from '@/features/online-store/interfaces/online-store.interface';
import type { ActiveQr, OnlineStoreQrs } from '../interfaces/qr.interface';

/** QR de Cóbrale que todavía se pueden pagar (el vendedor ve los suyos). */
export async function listActiveQrs(): Promise<ActiveQr[]> {
  const { items } = await authedRequest<{ items: ActiveQr[] }>('/charges/qr-vigentes');
  return items;
}

/** Estado de la tienda en línea (solo admin). */
export async function getOnlineStore(): Promise<OnlineStoreStatus> {
  const { onlineStore } = await authedRequest<{ onlineStore: OnlineStoreStatus }>('/online-store');
  return onlineStore;
}

/** QR vigentes de la tienda en línea (solo admin, con la tienda conectada). */
export function listStoreQrs(): Promise<OnlineStoreQrs> {
  return authedRequest<OnlineStoreQrs>('/online-store/qr-vigentes');
}
