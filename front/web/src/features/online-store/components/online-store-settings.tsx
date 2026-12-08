import Link from 'next/link';
import { formatDateTime } from '@/shared/format/format';
import { unlinkOnlineStore } from '../actions/online-store.action';
import type { OnlineStoreStatus } from '../interfaces/online-store.interface';
import { LinkStoreForm } from './link-store-form';

/**
 * Ajustes → Tienda en línea: conecta la tienda de WooCommerce (plugin CoDi con
 * pey) para ver sus QR vigentes en el panel, junto a los de Cóbrale.
 */
export function OnlineStoreSettings({ store }: { store: OnlineStoreStatus }) {
  return (
    <section aria-labelledby="online-store-title" className="flex flex-col gap-4">
      <div>
        <h2 id="online-store-title" className="text-lg font-semibold text-zinc-900">
          Tienda en línea
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-zinc-600">
          ¿Vendes en tu tienda de WooCommerce con el plugin «CoDi con pey»? Conéctala y verás en{' '}
          <Link href="/panel/qr" className="font-medium text-emerald-700 underline">
            QR vigentes
          </Link>{' '}
          los QR de tus pedidos que siguen esperando pago. La conexión es de solo lectura: Cóbrale no puede crear ni cambiar
          nada en tu tienda.
        </p>
      </div>
      {store.linked ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <span>
            Conectada con <strong>{store.storeName}</strong>
            {store.linkedAt && <> desde el {formatDateTime(store.linkedAt)}</>}.
          </span>
          <form action={unlinkOnlineStore}>
            <button type="submit" className="font-medium text-red-700 underline">
              Desconectar
            </button>
          </form>
        </div>
      ) : (
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-zinc-700">
          <li>En WordPress entra a WooCommerce → Ajustes → Pagos → CoDi (pey).</li>
          <li>En la sección «Cóbrale», da clic en «Generar código para Cóbrale».</li>
          <li>Copia el código (empieza con lk_) y pégalo aquí.</li>
        </ol>
      )}
      <LinkStoreForm linked={store.linked} />
    </section>
  );
}
