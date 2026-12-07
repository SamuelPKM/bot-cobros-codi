import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { GenerateGlobalForm } from '@/features/invoicing/components/generate-global-form';
import { GlobalInvoicesTable } from '@/features/invoicing/components/global-invoices-table';
import { GlobalsRangeForm } from '@/features/invoicing/components/globals-range-form';
import {
  parseGlobalsRange,
  yesterdayInMexicoCity,
} from '@/features/invoicing/policies/global-invoice.policy';
import { listGlobals } from '@/features/invoicing/services/global-invoices.service';
import { getInvoicingSettings } from '@/features/invoicing/services/invoicing.service';
import { FormAlert } from '@/shared/ui/form-alert';
import { TIPS_ENABLED } from '@/shared/config/features';

export const metadata: Metadata = { title: 'Facturas · Cóbrale' };

export default function FacturasPage({ searchParams }: PageProps<'/panel/facturas'>) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold text-zinc-900">Facturas globales</h1>
      <p className="text-sm text-zinc-700">
        Cada día, Cóbrale timbra una factura a público en general con las ventas que nadie facturó.
        {TIPS_ENABLED && ' La propina no se incluye.'}
      </p>
      <Suspense fallback={<p className="text-zinc-600">Cargando…</p>}>
        <Globals searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Globals({ searchParams }: { searchParams: PageProps<'/panel/facturas'>['searchParams'] }) {
  const user = await getCurrentUser();
  // Solo el admin ve las facturas (la API también lo revisa).
  if (user.role !== 'admin') redirect('/panel');

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    if (typeof value === 'string') params.set(key, value);
  const range = parseGlobalsRange(params);
  const settings = await getInvoicingSettings();

  return (
    <>
      {!settings.ready && (
        <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Todavía falta terminar de configurar tu facturación.{' '}
          <Link href="/panel/ajustes#facturacion" className="font-medium underline">
            Ir a Ajustes → Facturación
          </Link>
        </p>
      )}
      <section aria-labelledby="generar-title" className="flex flex-col gap-3">
        <h2 id="generar-title" className="text-lg font-semibold text-zinc-900">
          Generar la global de un día
        </h2>
        <GenerateGlobalForm maxDate={yesterdayInMexicoCity()} />
      </section>
      <section aria-labelledby="lista-title" className="flex flex-col gap-3">
        <h2 id="lista-title" className="text-lg font-semibold text-zinc-900">
          Tus facturas
        </h2>
        <GlobalsRangeForm
          from={range.ok ? range.from : params.get('from') ?? ''}
          to={range.ok ? range.to : params.get('to') ?? ''}
        />
        {range.ok ? <GlobalsList query={range.query} /> : <FormAlert message={range.error} />}
      </section>
    </>
  );
}

async function GlobalsList({ query }: { query: string }) {
  return <GlobalInvoicesTable globals={await listGlobals(query)} />;
}
