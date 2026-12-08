/** La tienda en línea (WooCommerce con el plugin CoDi) del negocio. */
export interface OnlineStoreStatus {
  /** false si el servidor no tiene la conexión con tiendas configurada. */
  available: boolean;
  linked: boolean;
  storeName: string | null;
  linkedAt: string | null;
}
