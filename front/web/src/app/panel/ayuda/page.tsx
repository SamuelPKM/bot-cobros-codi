import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { HelpDesk } from '@/features/help/components/help-desk';
import { MyMessages } from '@/features/help/components/my-messages';
import { SetupChecklist } from '@/features/help/components/setup-checklist';
import { assistantScript } from '@/features/help/policies/assistant-script.policy';
import { getHelpFacts, listMySupportMessages } from '@/features/help/services/help.service';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Ayuda · Cóbrale' };

/**
 * Ayuda: el asistente paso a paso (sin IA), la lista de configuración con su
 * estado real y el buzón para hablar con una persona.
 */
export default function AyudaPage() {
  return (
    <>
      <PageHeader
        title="Ayuda"
        description="Te guiamos para dejar todo listo y resolver lo más común. Si no se resuelve, escríbenos y te contesta una persona."
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Help />
      </Suspense>
    </>
  );
}

async function Help() {
  const [facts, { messages, staff }] = await Promise.all([getHelpFacts(), listMySupportMessages()]);
  return (
    <>
      {staff && (
        <p className="rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white">
          Eres parte del equipo de soporte.{' '}
          <Link href="/panel/soporte" className="font-semibold underline">
            Ver el buzón de todos
          </Link>
        </p>
      )}
      <HelpDesk script={assistantScript(facts)} />
      <MyMessages messages={messages} />
      <SetupChecklist facts={facts} />
    </>
  );
}
