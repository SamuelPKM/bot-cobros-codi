import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SupportForm } from '@/features/help/components/support-form';
import { SUPPORT_TOPICS, type SupportTopic } from '@/features/help/interfaces/help.interface';
import { BrandPage } from '@/shared/ui/brand-page';

export const metadata: Metadata = {
  title: 'Ayuda · Cóbrale',
  description: 'Escríbenos si tienes dudas con Cóbrale o con el plugin «CoDi con pey» para WooCommerce.',
};

/** Ayuda sin sesión: para quien todavía no entra al panel o usa el plugin de WooCommerce. */
export default function PublicHelpPage({ searchParams }: PageProps<'/ayuda'>) {
  return (
    <BrandPage>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10 md:py-14">
        <header className="flex flex-col gap-3">
          <h1 className="text-[clamp(2rem,5vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">
            ¿Te ayudamos?
          </h1>
          <p className="text-[1.0625rem] leading-relaxed text-muted text-pretty">
            Si ya tienes cuenta,{' '}
            <Link href="/entrar" className="font-semibold text-pine underline-offset-4 hover:underline">
              entra al panel
            </Link>{' '}
            y abre «Ayuda»: ahí el asistente revisa tu configuración y te guía paso a paso. Si no, déjanos tu mensaje y te
            contestamos por correo.
          </p>
        </header>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/70" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </main>
    </BrandPage>
  );
}

/** ?tema=plugin-woocommerce&origen=plugin: el asistente del plugin llega con el tema ya elegido. */
async function Form({ searchParams }: Pick<PageProps<'/ayuda'>, 'searchParams'>) {
  const { tema, origen } = await searchParams;
  const topic = typeof tema === 'string' && tema in SUPPORT_TOPICS ? (tema as SupportTopic) : undefined;
  return <SupportForm publicForm defaultTopic={topic} source={origen === 'plugin' ? 'plugin' : 'web'} />;
}
