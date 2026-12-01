import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { ConnectPeyWizard } from '@/features/businesses/components/connect-pey-wizard';
import { getMyBusiness } from '@/features/businesses/services/business.service';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Conectar con pey · Cóbrale' };

export default function ConectarPage() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Conectar con pey"
        description="Tres pasos para que tus cobros lleguen a tu cuenta y se marquen como pagados solos."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Wizard />
      </Suspense>
    </div>
  );
}

async function Wizard() {
  const user = await getCurrentUser();
  // Solo el admin conecta el negocio con pey (la API también lo revisa).
  if (user.role !== 'admin') redirect('/panel');
  return <ConnectPeyWizard business={await getMyBusiness()} />;
}
