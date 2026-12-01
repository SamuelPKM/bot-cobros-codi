import Link from 'next/link';
import { formatMoney, formatPhone } from '@/shared/format/format';
import { Card } from '@/shared/ui/card';
import { ArrowRightIcon } from '@/shared/ui/icons';
import type { PublicCharge } from '../interfaces/public-charge.interface';
import { ChargeStatusBadge } from './charge-status-badge';

const time = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

/** Los últimos cobros en una lista corta; la tabla completa está en Cobros. */
export function RecentCharges({ charges, showSeller }: { charges: PublicCharge[]; showSeller: boolean }) {
  return (
    <Card
      title="Últimos cobros"
      titleId="recent-title"
      flush
      action={
        charges.length > 0 && (
          <Link
            href="/panel/cobros"
            className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"
          >
            Ver todos <ArrowRightIcon className="h-4 w-4" />
          </Link>
        )
      }
    >
      {charges.length === 0 ? (
        <p className="px-5 pb-6 text-sm text-zinc-500">Aún no hay cobros. Haz el primero con «Cobrar».</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {charges.map((charge) => (
            <li key={charge.id}>
              <Link
                href={`/panel/cobros/${charge.id}`}
                className="flex items-center gap-4 px-5 py-3 transition hover:bg-zinc-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {charge.concept ?? (charge.payerPhone ? formatPhone(charge.payerPhone) : `Cobro #${charge.id}`)}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {time.format(new Date(charge.createdAt))}
                    {showSeller && ` · ${charge.seller.name}`}
                  </p>
                </div>
                <ChargeStatusBadge status={charge.status} />
                <span className="w-24 text-right text-sm font-semibold tabular-nums text-zinc-900">
                  {formatMoney(charge.amount)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
