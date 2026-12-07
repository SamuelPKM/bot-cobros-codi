import { formatMoney } from '@/shared/format/format';
import { Avatar } from '@/shared/ui/avatar';
import { Card } from '@/shared/ui/card';
import type { DailySummary } from '../interfaces/daily-summary.interface';
import { TIPS_ENABLED } from '@/shared/config/features';

/**
 * El equipo hoy (solo admin): una fila por persona, quien más cobró arriba,
 * con una barra para comparar de un vistazo. null para un vendedor.
 */
export function TeamToday({ summary }: { summary: DailySummary }) {
  const people = summary.byPerson;
  if (!people || people.length === 0) return null;
  const top = Math.max(...people.map((p) => p.paidAmount));

  return (
    <Card title="Tu equipo hoy" titleId="team-today-title">
      <ul className="flex flex-col gap-4">
        {people.map((person, i) => (
          <li key={person.userId} className="flex items-center gap-3">
            <Avatar name={person.name} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium text-zinc-900">{person.name}</span>
                <span className="text-sm font-semibold tabular-nums text-zinc-900">
                  {formatMoney(person.paidAmount)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-zinc-100" aria-hidden="true">
                <div
                  className="h-1.5 rounded-full bg-emerald-500"
                  style={{ width: top > 0 && person.paidAmount > 0 ? `${(person.paidAmount / top) * 100}%` : 0 }}
                />
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {person.paidCount} {person.paidCount === 1 ? 'pagado' : 'pagados'} · {person.pendingCount}{' '}
                {person.pendingCount === 1 ? 'pendiente' : 'pendientes'}
                {TIPS_ENABLED && person.paidTips > 0 && ` · ${formatMoney(person.paidTips)} de propina`}
                {i === 0 && person.paidAmount > 0 && (
                  <span className="ml-1.5 rounded-full bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                    Más cobró
                  </span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
