import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SupportForm } from '@/features/help/components/support-form';
import { SUPPORT_TOPICS, type SupportTopic } from '@/features/help/interfaces/help.interface';
import { Logo } from '@/shared/ui/logo';

export const metadata: Metadata = {
  title: 'Ayuda · Cóbrale',
  description: 'Escríbenos si tienes dudas con Cóbrale o con el plugin «CoDi con pey» para WooCommerce.',
};

/** Ayuda sin sesión: para quien todavía no entra al panel o usa el plugin de WooCommerce. */
export default function PublicHelpPage({ searchParams }: PageProps<'/ayuda'>) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <Link href="/" aria-label="Cóbrale, inicio" className="self-start">
        <Logo />
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="font-brand text-3xl font-semibold tracking-[-0.035em]">¿Te ayudamos?</h1>
        <p className="text-muted">
          Si ya tienes cuenta,{' '}
          <Link href="/entrar" className="font-semibold underline">
            entra al panel
          </Link>{' '}
          y abre «Ayuda»: ahí el asistente revisa tu configuración y te guía paso a paso. Si no, déjanos tu mensaje y te
          contestamos por correo.
        </p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** ?tema=plugin-woocommerce&origen=plugin: el asistente del plugin llega con el tema ya elegido. */
async function Form({ searchParams }: Pick<PageProps<'/ayuda'>, 'searchParams'>) {
  const { tema, origen } = await searchParams;
  const topic = typeof tema === 'string' && tema in SUPPORT_TOPICS ? (tema as SupportTopic) : undefined;
  return <SupportForm publicForm defaultTopic={topic} source={origen === 'plugin' ? 'plugin' : 'web'} />;
}
