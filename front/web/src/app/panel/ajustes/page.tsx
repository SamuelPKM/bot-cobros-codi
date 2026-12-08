import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { BusinessProfile, PaymentNotices } from '@/features/businesses/components/business-settings';
import { getMyBusiness } from '@/features/businesses/services/business.service';
import { InvoicingSettings } from '@/features/invoicing/components/invoicing-settings';
import { getInvoicingSettings } from '@/features/invoicing/services/invoicing.service';
import { OnlineStoreSettings } from '@/features/online-store/components/online-store-settings';
import { getOnlineStore } from '@/features/qr/services/qr.service';
import { WhatsAppSettings } from '@/features/whatsapp/components/whatsapp-settings';
import { getWhatsAppLink } from '@/features/whatsapp/services/whatsapp.service';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Ajustes · Cóbrale' };

/** Pestañas de Ajustes; las de negocio, avisos y facturación son solo del admin. */
const SECTIONS = [
  { id: 'negocio', label: 'Negocio', adminOnly: true },
  { id: 'avisos', label: 'Avisos de pago', adminOnly: true },
  { id: 'whatsapp', label: 'WhatsApp', adminOnly: false },
  { id: 'facturacion', label: 'Facturación', adminOnly: true },
  { id: 'tienda', label: 'Tienda en línea', adminOnly: true },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

export default function AjustesPage({ searchParams }: PageProps<'/panel/ajustes'>) {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <PageHeader title="Ajustes" description="Tu negocio, la conexión con pey, WhatsApp, facturación y tu tienda en línea." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Settings({ searchParams }: Pick<PageProps<'/panel/ajustes'>, 'searchParams'>) {
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  const sections = SECTIONS.filter((s) => isAdmin || !s.adminOnly);
  const requested = (await searchParams).seccion;
  const current: SectionId =
    sections.find((s) => s.id === requested)?.id ?? sections[0].id;

  let content: ReactNode;
  let pendingNotices = false;
  if (current === 'whatsapp') {
    content = <WhatsAppSettings link={await getWhatsAppLink()} />;
  } else if (current === 'facturacion') {
    content = <InvoicingSettings invoicing={await getInvoicingSettings()} />;
  } else if (current === 'tienda') {
    content = <OnlineStoreSettings store={await getOnlineStore()} />;
  } else {
    const business = await getMyBusiness();
    pendingNotices = !business.webhookConfigured;
    content = current === 'negocio' ? <BusinessProfile business={business} /> : <PaymentNotices business={business} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {sections.length > 1 && (
        <nav aria-label="Secciones de ajustes" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="inline-flex min-w-max gap-1 rounded-xl bg-zinc-100 p-1 text-sm">
            {sections.map((s) => (
              <Link
                key={s.id}
                href={s.id === sections[0].id ? '/panel/ajustes' : `/panel/ajustes?seccion=${s.id}`}
                // Cambiar de pestaña no deja paso en el historial: Atrás sale de Ajustes.
                replace
                scroll={false}
                aria-current={s.id === current ? 'page' : undefined}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium transition ${
                  s.id === current ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {s.label}
                {s.id === 'avisos' && pendingNotices && (
                  <span className="h-2 w-2 rounded-full bg-amber-500" aria-label="pendiente" />
                )}
              </Link>
            ))}
          </div>
        </nav>
      )}
      {current === 'avisos' && (
        <Link
          href="/panel/conectar"
          className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-900 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
        >
          <span>
            <strong className="block">Asistente para conectar con pey</strong>
            Te guía paso a paso y comprueba que los avisos de pago lleguen bien.
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
      <div className="rounded-2xl bg-white p-5 ring-1 ring-zinc-200/80 sm:p-8">{content}</div>
    </div>
  );
}
