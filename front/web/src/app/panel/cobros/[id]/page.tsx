import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ChargeDetail } from '@/features/charges/components/charge-detail';
import { getCharge } from '@/features/charges/services/charges.service';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Cobro · Cóbrale' };

export default function CobroPage({ params }: PageProps<'/panel/cobros/[id]'>) {
  return (
    <>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Charge params={params} />
      </Suspense>
    </>
  );
}

async function Charge({ params }: { params: PageProps<'/panel/cobros/[id]'>['params'] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const charge = await getCharge(id);
  return (
    <>
      <PageHeader
        title={`Cobro #${charge.id}`}
        back={
          <Link href="/panel/cobros" className="text-sm font-medium text-zinc-500 hover:text-zinc-900">
            ← Cobros
          </Link>
        }
      />
      <ChargeDetail charge={charge} />
    </>
  );
}
