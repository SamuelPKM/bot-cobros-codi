import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { closeSupportMessage } from '@/features/help/actions/support.action';
import { ReplyForm } from '@/features/help/components/reply-form';
import { SUPPORT_TOPICS } from '@/features/help/interfaces/help.interface';
import { listSupportInbox } from '@/features/help/services/help.service';
import { ApiError } from '@/shared/api/api-client';
import { formatDateTime } from '@/shared/format/format';
import { PageHeader } from '@/shared/ui/page-header';

export const metadata: Metadata = { title: 'Buzón de soporte · Cóbrale' };

const SOURCES = { panel: 'Panel', web: 'Página de ayuda', plugin: 'Plugin de WooCommerce' } as const;
const FILTERS = [
  { status: 'nuevo', label: 'Sin contestar' },
  { status: 'respondido', label: 'Respondidos' },
  { status: 'cerrado', label: 'Cerrados' },
] as const;

/** Solo el equipo de soporte: todos los mensajes del buzón de ayuda. */
export default function SoportePage({ searchParams }: PageProps<'/panel/soporte'>) {
  return (
    <>
      <PageHeader
        title="Buzón de soporte"
        description="Lo que el asistente no resolvió. Quien escribió desde el panel ve tu respuesta en su pantalla de Ayuda; a quien escribió sin sesión, contéstale a su correo."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<'/panel/soporte'>, 'searchParams'>) {
  const raw = (await searchParams).estado;
  const status = FILTERS.find((f) => f.status === raw)?.status ?? 'nuevo';
  let messages;
  try {
    ({ messages } = await listSupportInbox(status));
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) notFound();
    throw error;
  }
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filtro" className="inline-flex self-start rounded-xl bg-zinc-100 p-1 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f.status}
            href={`/panel/soporte?estado=${f.status}`}
            replace
            aria-current={f.status === status ? 'page' : undefined}
            className={`rounded-lg px-3 py-1.5 font-medium ${f.status === status ? 'bg-white shadow-sm' : 'text-zinc-600'}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {messages.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-200 px-6 py-10 text-center text-sm text-zinc-500">
          No hay mensajes aquí.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-zinc-200/80">
              <div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
                <span>
                  <strong className="text-zinc-900">{m.name}</strong>
                  {m.contactEmail && (
                    <>
                      {' · '}
                      <a href={`mailto:${m.contactEmail}`} className="underline">
                        {m.contactEmail}
                      </a>
                    </>
                  )}
                  {m.businessId && ` · negocio ${m.businessId}`} · {SOURCES[m.source]}
                </span>
                <span>
                  {SUPPORT_TOPICS[m.topic] ?? m.topic} · {formatDateTime(m.createdAt)}
                  {m.page && ` · ${m.page}`}
                </span>
              </div>
              <p className="text-sm whitespace-pre-line text-zinc-800">{m.body}</p>
              <ReplyForm id={m.id} current={m.reply} />
              {m.status !== 'cerrado' && (
                <form action={closeSupportMessage.bind(null, m.id)}>
                  <button type="submit" className="text-xs font-medium text-zinc-500 underline">
                    Cerrar sin contestar
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
