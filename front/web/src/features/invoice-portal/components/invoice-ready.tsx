import { ghostButton, h3, primaryButton } from '@/features/landing/styles';
import { formatDateTime, formatMoney } from '@/shared/format/format';
import type { IssuedInvoice } from '../interfaces/invoice-portal.interface';

/** La factura lista: folio fiscal y descargas de PDF y XML. */
export function InvoiceReady({
  code,
  invoice,
  email,
  alreadyInvoiced = false,
}: {
  code: string;
  invoice: IssuedInvoice;
  /** Correo al que se mandó (solo cuando se acaba de timbrar). */
  email?: string;
  alreadyInvoiced?: boolean;
}) {
  const base = `/facturar/${encodeURIComponent(code)}`;
  return (
    <section aria-live="polite" className="grid gap-4 rounded-[14px] bg-pine-soft p-6 md:p-8">
      <h2 className={h3}>{alreadyInvoiced ? 'Esta compra ya tiene factura' : '✅ Tu factura está lista'}</h2>
      {!alreadyInvoiced ? (
        <p className="text-muted">
          {email ? `También la mandamos a ${email}. ` : ''}Si no llega, revisa tu correo no deseado o descárgala aquí.
        </p>
      ) : null}
      <dl className="grid gap-2 font-figures text-sm tabular-nums">
        <div className="grid gap-0.5">
          <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Folio fiscal (UUID)</dt>
          <dd className="break-all">{invoice.uuid}</dd>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <div className="grid gap-0.5">
            <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Total</dt>
            <dd>{formatMoney(invoice.total)}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Emitida</dt>
            <dd>{formatDateTime(invoice.issuedAt)}</dd>
          </div>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        {/* Sin `download`: la ruta ya responde como adjunto y, si falla, regresa a esta página con el aviso. */}
        <a href={`${base}/pdf`} className={primaryButton}>
          Descargar PDF
        </a>
        <a href={`${base}/xml`} className={ghostButton}>
          Descargar XML
        </a>
      </div>
    </section>
  );
}
