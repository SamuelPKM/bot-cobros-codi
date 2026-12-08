import { formatDateTime } from '@/shared/format/format';
import { Card } from '@/shared/ui/card';
import { SUPPORT_TOPICS, type SupportMessage } from '../interfaces/help.interface';

const STATUS = {
  nuevo: { text: 'Esperando respuesta', className: 'bg-amber-50 text-amber-800' },
  respondido: { text: 'Respondido', className: 'bg-emerald-50 text-emerald-800' },
  cerrado: { text: 'Cerrado', className: 'bg-zinc-100 text-zinc-600' },
} as const;

/** Lo que has escrito al buzón y lo que te contestaron. */
export function MyMessages({ messages }: { messages: SupportMessage[] }) {
  if (messages.length === 0) return null;
  return (
    <Card title="Tus mensajes" titleId="my-messages-title">
      <ul className="flex flex-col gap-4">
        {messages.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
              <span>
                {SUPPORT_TOPICS[m.topic] ?? m.topic} · {formatDateTime(m.createdAt)}
              </span>
              <span className={`rounded-full px-2 py-0.5 font-medium ${STATUS[m.status].className}`}>
                {STATUS[m.status].text}
              </span>
            </div>
            <p className="text-sm whitespace-pre-line text-zinc-800">{m.body}</p>
            {m.reply && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
                <p className="mb-1 text-xs font-medium text-emerald-800">
                  Respuesta del equipo{m.repliedAt && ` · ${formatDateTime(m.repliedAt)}`}
                </p>
                <p className="whitespace-pre-line">{m.reply}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
