import { formatDateTime, formatMoney } from '@/shared/format/format';
import type { GlobalInvoice, GlobalInvoiceStatus } from '../interfaces/global-invoice.interface';
import { globalRowLabel, globalStatusLabel } from '../policies/global-invoice.policy';
import { RetryGlobalButton } from './retry-global-button';

const PILL: Record<GlobalInvoiceStatus, string> = {
  valid: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  issuing: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-zinc-200 text-zinc-700',
};

/** Facturas globales por día (la más reciente primero), con descargas y reintento. */
export function GlobalInvoicesTable({ globals }: { globals: GlobalInvoice[] }) {
  if (globals.length === 0)
    return <p className="text-zinc-600">Todavía no hay facturas globales.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="border-b border-zinc-200 text-zinc-600">
          <tr>
            <th className="py-2 pr-3 font-medium">Fecha</th>
            <th className="py-2 pr-3 font-medium">Ventas</th>
            <th className="py-2 pr-3 font-medium">Total</th>
            <th className="py-2 pr-3 font-medium">Estado</th>
            <th className="py-2 font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {globals.map((g) => (
            <tr key={g.id} className="border-b border-zinc-100 align-top">
              <td className="py-2 pr-3">{globalRowLabel(g)}</td>
              <td className="py-2 pr-3 tabular-nums">{g.salesCount}</td>
              <td className="py-2 pr-3 font-medium tabular-nums">
                {formatMoney(g.total)}
                {g.creditNotes.length > 0 && (
                  <div className="text-xs font-normal text-zinc-700">
                    <p>
                      {`Notas de crédito: ${g.creditNotes.length} (−${formatMoney(
                        g.creditNotes.reduce((sum, n) => sum + n.total, 0),
                      )})`}
                    </p>
                    <p className="font-medium">{`Total neto ${formatMoney(g.netTotal)}`}</p>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-emerald-800 underline">Ver notas de crédito</summary>
                      <ul className="mt-1 flex flex-col gap-1">
                        {g.creditNotes.map((n) => (
                          <li key={n.id} className="flex flex-wrap items-center gap-x-3">
                            <span>{n.issuedAt ? formatDateTime(n.issuedAt) : '—'}</span>
                            <span className="font-mono">{n.code}</span>
                            <span>{formatMoney(n.total)}</span>
                            <a href={`/panel/facturas/documentos/${n.id}/pdf`} className="text-emerald-800 underline">
                              PDF<span className="sr-only"> de la nota de crédito de la venta {n.code}</span>
                            </a>
                            <a href={`/panel/facturas/documentos/${n.id}/xml`} className="text-emerald-800 underline">
                              XML<span className="sr-only"> de la nota de crédito de la venta {n.code}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}
              </td>
              <td className="py-2 pr-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PILL[g.status]}`}>
                  {globalStatusLabel(g.status)}
                </span>
              </td>
              <td className="py-2">
                {g.status === 'valid' && (
                  <div className="flex gap-3">
                    <a href={`/panel/facturas/${g.id}/pdf`} className="font-medium text-emerald-800 underline">
                      PDF<span className="sr-only"> de la factura del {globalRowLabel(g)}</span>
                    </a>
                    <a href={`/panel/facturas/${g.id}/xml`} className="font-medium text-emerald-800 underline">
                      XML<span className="sr-only"> de la factura del {globalRowLabel(g)}</span>
                    </a>
                  </div>
                )}
                {g.status === 'failed' && (
                  <div className="flex flex-col items-start gap-1">
                    {g.error && <p className="text-xs text-red-800">{g.error}</p>}
                    <RetryGlobalButton date={g.date} />
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
