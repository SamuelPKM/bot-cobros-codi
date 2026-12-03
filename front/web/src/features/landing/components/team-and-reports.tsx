import { team } from '../content';
import { eyebrow, h2, wrap } from '../styles';
import { CheckIcon } from './icons';

/** Roles, topes, corte y reportes, con un recibo de ejemplo del día. */
export function TeamAndReports() {
  const { receipt } = team;
  return (
    <section id="equipo" className="pb-14 md:pb-20">
      <div className={`${wrap} grid items-center gap-12 lg:grid-cols-2`}>
        <div className="min-w-0">
          <p className={eyebrow}>{team.eyebrow}</p>
          <h2 className={`${h2} mt-4`}>{team.title}</h2>
          <ul className="mt-6 grid gap-4">
            {team.features.map((feature) => (
              <li key={feature.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                <span className="mt-1 text-pine">
                  <CheckIcon />
                </span>
                <div>
                  <b className="block">{feature.title}</b>
                  <span className="text-[0.975rem] text-muted">{feature.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <figure
          aria-label="Ejemplo de corte del día: pagado, pendiente y expirado, desglosado por vendedor"
          className="receipt relative min-w-0 rounded-md border border-line bg-card p-6 font-tech text-sm tabular-nums shadow-[0_24px_50px_-32px_rgb(15_36_29/0.4)]"
        >
          <div className="flex flex-wrap justify-between gap-3 border-b border-dashed border-line pb-3">
            <b className="font-display text-xl tracking-[-0.01em]">{receipt.title}</b>
            <span>{receipt.date}</span>
          </div>
          <dl className="grid gap-3 border-b border-dashed border-line py-4 sm:grid-cols-3">
            <div className="grid gap-1">
              <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Pagado</dt>
              <dd className="text-[1.05rem] font-semibold text-paid">{receipt.totals.paid}</dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Pendiente</dt>
              <dd className="text-[1.05rem] font-semibold text-pending">{receipt.totals.pending}</dd>
            </div>
            <div className="grid gap-1">
              <dt className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Expirado</dt>
              <dd className="text-[1.05rem] font-semibold text-expired">{receipt.totals.expired}</dd>
            </div>
          </dl>
          <div className="overflow-x-auto">
            <table className="mt-3 w-full border-collapse">
              <thead>
                <tr className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">
                  <th className="py-1.5 text-left font-normal">Vendedor</th>
                  <th className="py-1.5 pl-4 text-right font-normal">Cobros</th>
                  <th className="py-1.5 pl-4 text-right font-normal">Propinas</th>
                  <th className="py-1.5 pl-4 text-right font-normal">Pagado</th>
                </tr>
              </thead>
              <tbody>
                {receipt.rows.map((row) => (
                  <tr key={row.seller} className="border-t border-line whitespace-nowrap">
                    <td className="py-2">{row.seller}</td>
                    <td className="py-2 pl-4 text-right">{row.charges}</td>
                    <td className="py-2 pl-4 text-right">{row.tips}</td>
                    <td className="py-2 pl-4 text-right">{row.paid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <figcaption className="mt-4 flex flex-wrap justify-between gap-3 text-xs text-muted">
            <span>Zona horaria: Ciudad de México</span>
            <span className="rounded-full bg-lime-soft px-2 py-0.5 text-ink">Datos de ejemplo</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
