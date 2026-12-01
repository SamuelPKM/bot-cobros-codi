import type { Metadata } from 'next';
import { NewChargeForm } from '@/features/charges/components/new-charge-form';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Nuevo cobro · Cóbrale' };

export default function NuevoCobroPage() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <PageHeader title="Nuevo cobro" description="Elige cómo te van a pagar, escribe el monto y listo." />
      <NewChargeForm />
    </div>
  );
}
