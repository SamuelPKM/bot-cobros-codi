import Link from 'next/link';
import { invoice, methods, routes, siteDomain } from '../content';
import { container, lede } from '../ui';
import { BrowserFrame } from './browser-frame';
import { ArrowRightIcon, CheckIcon } from './icons';
import { InvoiceDemo } from './invoice-demo';
import { PhoneFrame } from './phone-frame';
import { MaskedLines, Reveal } from './reveal';
import { AppScreen, shots } from './shot';
import { TipPicker } from './tip-picker';
import { TIPS_ENABLED } from '@/shared/config/features';

/**
 * Propina y factura, con la imagen a la izquierda: el cobro pagado en la app (captura real,
 * con su código de factura) junto a la página de facturación, que se llena sola con ese
 * código. A la derecha, el texto y el selector de propina, que se puede tocar.
 */
export function Invoice() {
  return (
    <section id="factura" aria-labelledby="factura-h" className="overflow-x-clip py-20 md:py-24 lg:py-32">
      <div className={`${container} grid gap-x-12 gap-y-14 lg:grid-cols-12`}>
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <MaskedLines
            id="factura-h"
            className="font-brand text-[clamp(2.25rem,4.2vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em]"
            lines={TIPS_ENABLED ? ['Propina en el mismo pago.', 'Factura con un código.'] : ['Factura con un código.']}
          />
          <Reveal className="mt-5 grid gap-6">
            {TIPS_ENABLED && (
              <>
                <p className={lede}>{methods.tip.text}</p>
                <TipPicker />
              </>
            )}
            <p className="text-muted">{invoice.text}</p>
            <ul className="grid gap-2.5 text-[0.9375rem]">
              {invoice.facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2.5">
                  <span className="grid size-5 place-items-center rounded-full bg-pine-soft text-pine">
                    <CheckIcon className="size-3" />
                  </span>
                  {fact}
                </li>
              ))}
            </ul>
            <Link
              href={routes.invoicePortal}
              className="group inline-flex min-h-11 w-fit items-center gap-2 font-semibold text-pine underline decoration-pine/30 underline-offset-4 transition-colors hover:decoration-pine"
            >
              ¿Te dieron un código? Factura tu compra
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>

        {/* El celular y la página de facturación lado a lado, con aire entre los dos. */}
        <div className="grid gap-8 sm:grid-cols-[minmax(0,12.5rem)_minmax(0,1fr)] sm:items-center sm:gap-8 lg:col-span-7 lg:row-start-1 lg:self-center xl:gap-10">
          <Reveal className="sm:order-2">
            <BrowserFrame
              url={`${siteDomain}/facturar`}
              label="La página de facturación: el cliente escribe el código H3TZ8PWD, captura su RFC, régimen y uso del CFDI, y descarga su factura en PDF y XML"
            >
              <InvoiceDemo />
            </BrowserFrame>
          </Reveal>
          <Reveal className="mx-auto w-[min(60vw,13rem)] sm:order-1 sm:w-full" delay={0.15}>
            <PhoneFrame label="La app de Cóbrale con el cobro pagado: $165.00 por push al celular, y el código H3TZ8PWD para que el cliente pida su factura.">
              <AppScreen shot={shots.appCobroPagado} sizes="(min-width: 640px) 200px, 60vw" />
            </PhoneFrame>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
