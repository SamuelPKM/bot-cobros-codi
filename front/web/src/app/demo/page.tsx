import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DemoChat } from '@/features/demo/components/demo-chat';
import { getDemoInfo } from '@/features/demo/services/demo-info.service';
import { formatMoney } from '@/shared/format/format';
import { BrandPage } from '@/shared/ui/brand-page';

export const metadata: Metadata = {
  title: 'Demo · Cóbrale',
  description: 'Prueba Cóbrale sin cuenta: cobra con CoDi por push, QR o liga de pago.',
};

export default function DemoPage() {
  return (
    <BrandPage>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10 md:py-14">
        <header className="flex flex-col gap-3">
          <span className="flex w-fit items-center gap-2 rounded-full bg-card px-3 py-1 text-sm font-semibold text-pine ring-1 ring-line">
            <span className="size-2 rounded-full bg-lime-dot" aria-hidden="true" />
            Demo sin cuenta
          </span>
          <h1 className="text-[clamp(2rem,5vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">
            Prueba Cóbrale
          </h1>
        </header>
        <Suspense fallback={<p className="text-muted">Cargando la demo…</p>}>
          <Demo />
        </Suspense>
      </main>
    </BrandPage>
  );
}

async function Demo() {
  const info = await getDemoInfo();
  if (!info)
    return (
      <p className="rounded-2xl bg-card px-5 py-4 text-muted ring-1 ring-line">
        La demo no está disponible en este momento.
      </p>
    );
  return (
    <>
      <p className="text-[1.0625rem] leading-relaxed text-muted text-pretty">
        Escribe como si fueras parte de <strong className="text-ink">{info.businessName}</strong>: es la misma
        conversación que por WhatsApp. <strong className="text-ink">Los cobros son reales</strong>, de hasta{' '}
        <span className="font-figures text-ink">{formatMoney(info.maxAmount)}</span> y {info.chargesPerHour} por hora; el
        dinero llega a la cuenta de {info.businessName}.
      </p>
      <DemoChat />
    </>
  );
}
