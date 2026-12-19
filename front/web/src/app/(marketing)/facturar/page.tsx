import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CodeForm } from '@/features/invoice-portal/components/code-form';
import { InvoiceForm } from '@/features/invoice-portal/components/invoice-form';
import { InvoiceIllustration } from '@/features/invoice-portal/components/invoice-illustration';
import { InvoiceReady } from '@/features/invoice-portal/components/invoice-ready';
import { PortalSteps } from '@/features/invoice-portal/components/portal-steps';
import { PurchaseSummary } from '@/features/invoice-portal/components/purchase-summary';
import { cleanCode } from '@/features/invoice-portal/policies/invoice-form.policy';
import { getCatalogs, getPurchase } from '@/features/invoice-portal/services/invoice-portal.service';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { footer, routes } from '@/features/landing/content';
import { lede, wrap } from '@/features/landing/styles';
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

/** Ayudas cortas junto a la ilustración. */
const help = [
  { icon: '🧾', title: '¿Dónde está mi código?', text: 'En el comprobante o en el mensaje que te mandó el negocio al pagar.' },
  { icon: '📅', title: 'Tienes 3 meses', text: 'Puedes facturar tu compra hasta 3 meses después de pagarla.' },
  { icon: '📩', title: 'PDF y XML', text: 'La descargas aquí y también te llega a tu correo.' },
];

export default function FacturarPage({ searchParams }: PageProps<'/facturar'>) {
  return (
    <>
      <header className="border-b border-line">
        <div className={`${wrap} flex items-center gap-4 py-3`}>
          <Link href="/" className="flex items-center gap-2 font-brand text-[1.375rem] font-semibold tracking-[-0.03em]">
            <LogoMark size={32} />
            Cóbrale
          </Link>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="relative isolate overflow-hidden">
        {/* Una banda verde suave arriba, para que la página no se vea vacía. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[30rem] bg-[linear-gradient(180deg,var(--l-pine-soft),transparent)] opacity-80"
        />
        <div className={`${wrap} grid gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-10 lg:py-20`}>
          <div className="grid content-start gap-8 lg:col-span-7">
            <div className="grid gap-4">
              <h1 className="font-brand text-[clamp(2.5rem,5.5vw,3.75rem)] font-semibold leading-[1] tracking-[-0.045em] text-balance">
                Factura tu compra <span className="text-pine">en un minuto</span>
              </h1>
              <p className={lede}>
                Escribe el código que te dio el negocio al pagar. Revisas la compra, capturas tus datos fiscales y
                descargas tu factura en PDF y XML.
              </p>
            </div>
            <Suspense fallback={<p className="text-muted">Buscando tu compra…</p>}>
              <Portal searchParams={searchParams} />
            </Suspense>
            <ul className="grid gap-3 sm:grid-cols-3">
              {help.map((item) => (
                <li key={item.title} className="flex gap-3 rounded-2xl border border-line bg-card/80 p-4 sm:grid sm:content-start">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-pine-soft text-[1.0625rem]">
                    {item.icon}
                  </span>
                  <span>
                    <span className="block font-semibold">{item.title}</span>
                    <span className="block text-[0.9375rem] text-muted">{item.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Decorativa: del comprobante a la factura (el texto de la izquierda ya lo explica). */}
          <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
            <InvoiceIllustration />
          </div>
        </div>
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
  const params = await searchParams;
  const raw = params.codigo;
  const code = cleanCode(typeof raw === 'string' ? raw : '');
  const downloadFailed = params.descarga === 'error';
  if (!code)
    return (
      <div className="grid gap-5">
        <PortalSteps current={1} />
        <CodeForm />
      </div>
    );

  const lookup = await getPurchase(code);
  if (!lookup.ok)
    return (
      <div className="grid gap-6">
        <PortalSteps current={1} />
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
        <PortalSteps current={3} />
        {downloadFailed && (
          <p role="alert" className="rounded-xl border border-expired/40 bg-card p-4 font-semibold text-expired">
            No pudimos descargar tu factura por ahora. Intenta de nuevo en unos minutos.
          </p>
        )}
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
      <PortalSteps current={2} />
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
