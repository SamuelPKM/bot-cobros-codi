import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CodeForm } from '@/features/invoice-portal/components/code-form';
import { InvoiceForm } from '@/features/invoice-portal/components/invoice-form';
import { InvoiceReady } from '@/features/invoice-portal/components/invoice-ready';
import { PurchaseSummary } from '@/features/invoice-portal/components/purchase-summary';
import { cleanCode } from '@/features/invoice-portal/policies/invoice-form.policy';
import { getCatalogs, getPurchase } from '@/features/invoice-portal/services/invoice-portal.service';
import { ThemeToggle } from '@/features/landing/components/theme-toggle';
import { footer, routes } from '@/features/landing/content';
import { eyebrow, lede, wrap } from '@/features/landing/styles';
import { ApiError } from '@/shared/api/api-client';
import { LogoMark } from '@/shared/ui/logo';

export const metadata: Metadata = {
  title: 'Factura tu compra · Cóbrale',
  description: 'Saca la factura (CFDI 4.0) de tu compra con el código que te dio el negocio. Descárgala en PDF y XML.',
  alternates: { canonical: '/facturar' },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: 'Cóbrale',
    url: '/facturar',
    title: 'Factura tu compra · Cóbrale',
    description: 'Saca la factura de tu compra con el código que te dio el negocio.',
  },
  // La URL puede llevar el código de una compra: que no viaje como referer.
  referrer: 'no-referrer',
};

export default function FacturarPage({ searchParams }: PageProps<'/facturar'>) {
  return (
    <>
      <header className="border-b border-line">
        <div className={`${wrap} flex items-center gap-4 py-3`}>
          <Link href="/" className="flex items-center gap-2 font-display text-[1.375rem] font-extrabold tracking-[-0.03em]">
            <LogoMark size={32} />
            Cóbrale
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className={`${wrap} grid max-w-[44rem] gap-8 py-12 md:py-16`}>
        <div className="grid gap-4">
          <p className={eyebrow}>Facturación</p>
          <h1 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-balance">
            Factura tu compra
          </h1>
          <p className={lede}>
            Escribe el código que te dio el negocio al pagar. Revisas la compra, capturas tus datos fiscales y descargas
            tu factura en PDF y XML.
          </p>
        </div>
        <Suspense fallback={<p className="text-muted">Buscando tu compra…</p>}>
          <Portal searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="border-t border-line text-sm text-muted">
        <div className={`${wrap} flex flex-wrap justify-between gap-4 py-8`}>
          <p className="max-w-[36rem]">
            Tus datos fiscales solo se usan para timbrar tu factura con el SAT. {footer.disclaimer}
          </p>
          <Link href={routes.privacy} className="text-ink underline underline-offset-2">
            Aviso de privacidad
          </Link>
        </div>
      </footer>
    </>
  );
}

async function Portal({ searchParams }: { searchParams: PageProps<'/facturar'>['searchParams'] }) {
  const raw = (await searchParams).codigo;
  const code = cleanCode(typeof raw === 'string' ? raw : '');
  if (!code) return <CodeForm />;

  const lookup = await getPurchase(code);
  if (!lookup.ok)
    return (
      <div className="grid gap-6">
        <p role="alert" className="rounded-xl border border-expired/40 bg-card p-4 font-semibold text-expired">
          {lookup.message}
        </p>
        <CodeForm defaultValue={code} />
      </div>
    );

  const { purchase } = lookup;
  if (purchase.status === 'invoiced' && purchase.invoice)
    return (
      <div className="grid gap-6">
        <PurchaseSummary purchase={purchase} />
        <InvoiceReady code={purchase.code} invoice={purchase.invoice} alreadyInvoiced />
      </div>
    );

  if (purchase.status === 'expired')
    return (
      <div className="grid gap-6">
        <PurchaseSummary purchase={purchase} />
        <p role="alert" className="rounded-xl border border-expired/40 bg-card p-4 font-semibold text-expired">
          Ya pasó el plazo para facturar esta compra (3 meses desde la compra). Pide tu factura directamente al
          negocio.
        </p>
      </div>
    );

  const catalogs = await getCatalogs().catch((error: unknown) => {
    if (error instanceof ApiError) return error;
    throw error;
  });

  return (
    <div className="grid gap-6">
      <PurchaseSummary purchase={purchase} />
      {catalogs instanceof ApiError ? (
        <p role="alert" className="rounded-xl border border-expired/40 bg-card p-4 font-semibold text-expired">
          {catalogs.message}
        </p>
      ) : (
        <InvoiceForm code={purchase.code} catalogs={catalogs} />
      )}
      <p className="text-sm text-muted">
        ¿No es tu compra?{' '}
        <Link href="/facturar" className="font-semibold text-pine underline underline-offset-2">
          Escribe otro código
        </Link>
      </p>
    </div>
  );
}
