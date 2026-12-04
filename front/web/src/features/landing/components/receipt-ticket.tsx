import { figures } from '../ui';

/**
 * El comprobante: el motivo de la página. Papel con borde troquelado arriba y abajo,
 * números tabulares y la clave de rastreo. Los datos son los del chat de ejemplo.
 */
export const paidReceipt = {
  amount: '$150.00',
  rows: [
    ['Concepto', 'Corte de pelo'],
    ['Al', '55 1234 5678'],
    ['Hora', '7:12 p.m.'],
  ],
  trackingLabel: 'Clave de rastreo',
  tracking: 'CODI20261203191248',
};

const perforated =
  '[mask:radial-gradient(circle_at_7px_0,transparent_5px,#000_5.5px)_0_0/14px_51%_repeat-x,radial-gradient(circle_at_7px_100%,transparent_5px,#000_5.5px)_0_100%/14px_51%_repeat-x]';

export function ReceiptTicket({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-[15.5rem] bg-[#fffdf7] px-5 pb-6 pt-6 text-[#16181a] ${perforated} ${className}`}
    >
      <div className="flex items-center justify-between text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[#5d6268]">
        <span>Comprobante</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f5ec] px-2 py-0.5 tracking-[0.06em] text-[#047857]">
          <span className="size-1.5 rounded-full bg-[#047857]" />
          Pagado
        </span>
      </div>
      <p className={`${figures} mt-4 text-[2.125rem] font-medium leading-none tracking-[-0.03em]`}>{paidReceipt.amount}</p>
      <dl className="mt-4 grid gap-1.5 border-t border-dashed border-[#d6d3c8] pt-3.5 text-[0.75rem]">
        {paidReceipt.rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-[#5d6268]">{label}</dt>
            <dd className={figures}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3.5 border-t border-dashed border-[#d6d3c8] pt-3">
        <p className="text-[0.6875rem] text-[#5d6268]">{paidReceipt.trackingLabel}</p>
        <p className={`${figures} mt-0.5 text-[0.8125rem] tracking-[0.02em]`}>{paidReceipt.tracking}</p>
      </div>
    </div>
  );
}
