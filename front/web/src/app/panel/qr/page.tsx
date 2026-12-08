import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { AutoRefresh } from '@/features/qr/components/auto-refresh';
import { QrCard } from '@/features/qr/components/qr-card';
import { getOnlineStore, listActiveQrs, listStoreQrs } from '@/features/qr/services/qr.service';
import { ApiError } from '@/shared/api/api-client';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'QR vigentes · Cóbrale' };

const grid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';
const skeleton = <div className="h-72 animate-pulse rounded-2xl bg-zinc-200/70" />;

/**
 * Los QR que todavía se pueden pagar: los de Cóbrale y, si el negocio conectó
 * su tienda en línea, los de sus pedidos. Se actualiza solo cada 20 s.
 */
export default function QrPage() {
  return (
    <>
      <PageHeader
        title="QR vigentes"
        description="Los QR que tu cliente todavía puede escanear. Úsalos si alguien regresa a pagar o para mostrarlo en otra pantalla. Desaparecen solos cuando se pagan o vencen."
      />
      <AutoRefresh seconds={20} />
      <Suspense fallback={skeleton}>
        <CobraleQrs />
      </Suspense>
      <Suspense fallback={skeleton}>
        <StoreQrs />
      </Suspense>
    </>
  );
}

async function CobraleQrs() {
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  const items = await listActiveQrs();
  return (
    <Card
      title="De Cóbrale"
      titleId="cobrale-qr-title"
      subtitle={isAdmin ? 'Cobros por QR de todo tu equipo' : 'Tus cobros por QR'}
    >
      {items.length === 0 ? (
        <Empty>
          No hay QR esperando pago.{' '}
          <Link href="/panel/cobros/nuevo" className="font-medium text-emerald-700 underline">
            Haz un cobro con QR
          </Link>
          .
        </Empty>
      ) : (
        <ul className={grid}>
          {items.map(({ charge, qr }) => (
            <QrCard
              key={charge.id}
              qrString={qr.qrString}
              amount={charge.amount}
              expiresAt={qr.expiresAt}
              title={charge.concept || `Cobro #${charge.id}`}
              footer={
                <span className="flex flex-wrap justify-center gap-x-3 text-xs text-zinc-500">
                  {isAdmin && <span>Cobró {charge.seller.name}</span>}
                  <Link href={`/panel/cobros/${charge.id}`} className="font-medium text-emerald-700 underline">
                    Ver cobro
                  </Link>
                </span>
              }
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Solo el admin ve la tienda en línea; si no está conectada, invita a conectarla. */
async function StoreQrs() {
  const user = await getCurrentUser();
  if (user.role !== 'admin') return null;
  const store = await getOnlineStore();
  if (!store.available) return null;

  if (!store.linked) {
    return (
      <Card title="De tu tienda en línea" titleId="store-qr-title">
        <Empty>
          ¿Vendes en WooCommerce con el plugin «CoDi con pey»?{' '}
          <Link href="/panel/ajustes?seccion=tienda" className="font-medium text-emerald-700 underline">
            Conecta tu tienda
          </Link>{' '}
          y aquí verás los QR de tus pedidos en línea.
        </Empty>
      </Card>
    );
  }

  let result;
  try {
    result = await listStoreQrs();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return (
      <Card title={`De ${store.storeName}`} titleId="store-qr-title">
        <Empty>No pudimos consultar tu tienda en este momento. Lo volvemos a intentar en unos segundos.</Empty>
      </Card>
    );
  }

  return (
    <Card title={`De ${result.storeName}`} titleId="store-qr-title" subtitle="Pedidos de tu tienda en línea esperando pago">
      {!result.reachable ? (
        <Empty>
          Tu tienda ya no reconoce el código de conexión.{' '}
          <Link href="/panel/ajustes?seccion=tienda" className="font-medium text-emerald-700 underline">
            Conéctala otra vez
          </Link>
          .
        </Empty>
      ) : result.qrs.length === 0 ? (
        <Empty>Ningún pedido de tu tienda está esperando pago por QR.</Empty>
      ) : (
        <ul className={grid}>
          {result.qrs.map((qr) => (
            <QrCard
              key={qr.id}
              qrString={qr.qrString}
              amount={qr.amount}
              expiresAt={qr.expiresAt}
              title={`Pedido #${qr.orderId}`}
              footer={<span className="text-xs text-zinc-500">Tienda en línea</span>}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-zinc-200 px-6 py-10 text-center text-sm text-zinc-500">
      {children}
    </p>
  );
}
