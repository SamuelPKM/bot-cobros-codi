import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { ChargesTable } from '@/features/charges/components/charges-table';
import { listCharges } from '@/features/charges/services/charges.service';
import { CsvDownloadForm } from '@/features/reports/components/csv-download-form';
import { Card } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';
import { secondaryButton } from '@/shared/ui/styles';

export const metadata: Metadata = { title: 'Cobros · Cóbrale' };

export default function CobrosPage() {
  return (
    <>
      <PageHeader
        title="Cobros"
        description="Los cobros más recientes. Abre uno para ver su detalle o mandar un respaldo."
        actions={
          <Link href="/panel/qr" className={secondaryButton}>
            QR vigentes
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Charges />
      </Suspense>
      <Card title="Exportar a Excel" titleId="export-title" subtitle="Para tu contador o tus propios reportes.">
        <CsvDownloadForm />
      </Card>
    </>
  );
}

async function Charges() {
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  const charges = await listCharges(100);
  return (
    <Card
      title={isAdmin ? 'Cobros del negocio' : 'Tus cobros'}
      titleId="charges-title"
      subtitle={`${charges.length} ${charges.length === 1 ? 'cobro' : 'cobros'}`}
      flush
    >
      <ChargesTable charges={charges} showSeller={isAdmin} />
    </Card>
  );
}
