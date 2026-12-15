import { card } from '@/features/landing/styles';
import { formatDateTime, formatMoney } from '@/shared/format/format';
import type { Purchase } from '../interfaces/invoice-portal.interface';
import { formatCode } from '../policies/invoice-form.policy';
import { TIPS_ENABLED } from '@/shared/config/features';

/** La compra que se va a facturar, para que el cliente confirme que es la suya. */
export function PurchaseSummary({ purchase }: { purchase: Purchase }) {
  return (
    <section aria-label="Tu compra" className={`${card} grid gap-4 p-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-brand text-xl font-semibold tracking-[-0.01em]">{purchase.business.name}</h2>
        <span className="font-figures text-sm tracking-[0.12em] text-muted">{formatCode(purchase.code)}</span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-0.5">
          <dt className="text-[0.75rem] uppercase tracking-[0.08em] text-muted">Fecha</dt>
          <dd>{formatDateTime(purchase.date)}</dd>
        </div>
        <div className="grid min-w-0 gap-0.5">
          <dt className="text-[0.75rem] uppercase tracking-[0.08em] text-muted">Concepto</dt>
          <dd className="[overflow-wrap:anywhere]">{purchase.concept || 'Sin concepto'}</dd>
        </div>
        <div className="grid gap-0.5">
          <dt className="text-[0.75rem] uppercase tracking-[0.08em] text-muted">A facturar</dt>
          <dd className="font-figures text-lg font-semibold tabular-nums">{formatMoney(purchase.subtotal)}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted">
        {TIPS_ENABLED && 'La propina no se factura. '}El IVA va incluido en el total.
      </p>
    </section>
  );
}
