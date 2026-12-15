import Link from 'next/link';
import { formatDateTime, formatMoney, formatPhone } from '@/shared/format/format';
import type { PublicCharge } from '../interfaces/public-charge.interface';
import { invoiceColumnLabel } from '../policies/charge-view.policy';
import { ChargeStatusBadge } from './charge-status-badge';
import { TIPS_ENABLED } from '@/shared/config/features';

interface ChargesTableProps {
  charges: PublicCharge[];
  /** El admin ve quién cobró; el vendedor solo ve los suyos. */
  showSeller: boolean;
}

const th = 'px-5 py-3 text-xs font-medium uppercase tracking-wide text-muted';
const td = 'px-5 py-3.5';

/** Todos los cobros recientes; cada fila abre el detalle. */
export function ChargesTable({ charges, showSeller }: ChargesTableProps) {
  if (charges.length === 0)
    return <p className="px-5 py-10 text-center text-sm text-muted">Aún no hay cobros. Haz el primero con «Cobrar».</p>;

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[50rem] text-left text-sm">
        <thead className="border-b border-line bg-band/60">
          <tr>
            <th className={th}>Estado</th>
            <th className={`${th} text-right`}>Total</th>
            {TIPS_ENABLED && <th className={`${th} text-right`}>Propina</th>}
            <th className={th}>Cliente</th>
            <th className={th}>Concepto</th>
            {showSeller && <th className={th}>Cobró</th>}
            <th className={th}>Factura</th>
            <th className={th}>Fecha</th>
            <th className={th}>
              <span className="sr-only">Detalle</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {charges.map((charge) => (
            <tr key={charge.id} className="transition hover:bg-band">
              <td className={td}>
                <ChargeStatusBadge status={charge.status} />
              </td>
              <td className={`${td} text-right font-semibold tabular-nums text-ink`}>
                {formatMoney(charge.amount)}
              </td>
              {TIPS_ENABLED && (
                <td className={`${td} text-right tabular-nums text-muted`}>
                  {charge.tip > 0 ? formatMoney(charge.tip) : '—'}
                </td>
              )}
              <td className={`${td} whitespace-nowrap tabular-nums text-muted`}>{formatPhone(charge.payerPhone)}</td>
              <td className={`${td} max-w-56 truncate text-ink`}>{charge.concept ?? '—'}</td>
              {showSeller && <td className={`${td} whitespace-nowrap text-muted`}>{charge.seller.name}</td>}
              <td data-col="factura" className={`${td} whitespace-nowrap text-muted`}>
                {invoiceColumnLabel(charge)}
              </td>
              <td className={`${td} whitespace-nowrap text-muted`}>{formatDateTime(charge.createdAt)}</td>
              <td className={`${td} text-right`}>
                <Link
                  href={`/panel/cobros/${charge.id}`}
                  className="font-medium text-pine hover:underline"
                >
                  Ver <span className="sr-only">cobro {charge.id}</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
