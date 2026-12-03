import Link from 'next/link';
import { routes, tipAndInvoice } from '../content';
import { card, ghostButton, h3, wrap } from '../styles';
import { RichText } from './rich-text';
import { SectionHead } from './section-head';

/** Propina en el mismo pago y factura con código. */
export function TipAndInvoice() {
  const { tip, invoice } = tipAndInvoice;
  return (
    <section id="factura" className="pb-14 md:pb-20">
      <div className={wrap}>
        <SectionHead label={tipAndInvoice.eyebrow} title={tipAndInvoice.title} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <article aria-label="Ejemplo de cobro con propina" className={`${card} grid content-start gap-4 p-6 md:p-8`}>
            <h3 className={h3}>{tip.title}</h3>
            <p className="text-muted">{tip.text}</p>
            <div aria-hidden="true" className="flex flex-wrap gap-2">
              {tip.options.map((option) => (
                <span
                  key={option}
                  className={`rounded-full border px-3.5 py-2 text-sm font-semibold leading-none ${
                    option === tip.selected ? 'border-pine bg-pine text-paper' : 'border-line bg-paper text-ink'
                  }`}
                >
                  {option}
                </span>
              ))}
            </div>
            <dl className="grid gap-1 border-t border-dashed border-line pt-3 font-tech text-[0.9375rem] tabular-nums">
              {tip.lines.map((line) => (
                <div key={line.label} className="flex justify-between gap-3">
                  <dt>{line.label}</dt>
                  <dd>{line.amount}</dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between gap-3 border-t border-line pt-2 text-[1.05rem] font-semibold">
                <dt>{tip.total.label}</dt>
                <dd>{tip.total.amount}</dd>
              </div>
            </dl>
          </article>

          <article className="grid min-w-0 content-start gap-4 rounded-[14px] bg-pine-soft p-6 md:p-8">
            <h3 className={h3}>{invoice.title}</h3>
            <p className="text-muted">{invoice.text}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span
                aria-label="Código de factura de ejemplo"
                className="whitespace-nowrap rounded-[10px] border border-dashed border-pine bg-card px-4 py-3 font-tech text-[clamp(1.5rem,3.6vw,2.1rem)] font-semibold leading-none tracking-[0.18em] text-pine"
              >
                {invoice.sampleCode}
              </span>
              <small className="max-w-[16rem] text-[0.8125rem] text-muted">{invoice.sampleNote}</small>
            </div>
            <ol className="grid list-decimal gap-2 pl-5 marker:font-tech marker:font-semibold marker:text-pine">
              {invoice.steps.map((step) => (
                <li key={step}>
                  <RichText text={step} />
                </li>
              ))}
            </ol>
            <div aria-label="Formatos de la factura" className="flex gap-2">
              {invoice.files.map((file) => (
                <span
                  key={file}
                  className="rounded-md border border-line bg-card px-2 py-1.5 font-tech text-[0.72rem] font-semibold leading-none tracking-[0.08em]"
                >
                  {file}
                </span>
              ))}
            </div>
            <p className="text-muted">{invoice.note}</p>
            <Link href={routes.invoicePortal} className={`${ghostButton} justify-self-start`}>
              {invoice.portalCta}
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
