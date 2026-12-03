import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getBusinessProfile } from '@/features/businesses/services/business.service';
import { NewChargeForm } from '@/features/charges/components/new-charge-form';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Nuevo cobro · Cóbrale' };

export default function NuevoCobroPage() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <PageHeader title="Nuevo cobro" description="Elige cómo te van a pagar, escribe el monto y listo." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Form />
      </Suspense>
    </div>
  );
}

/** El giro del negocio decide si hay propina (cualquiera del equipo lo puede leer). */
async function Form() {
  const { businessType } = await getBusinessProfile();
  return <NewChargeForm businessType={businessType} />;
}
