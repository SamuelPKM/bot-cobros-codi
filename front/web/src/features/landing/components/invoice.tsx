import Link from 'next/link';
import { invoice, methods, routes } from '../content';
import { container, lede } from '../ui';
import { BrowserFrame } from './browser-frame';
import { ArrowRightIcon, CheckIcon } from './icons';
import { InvoiceDemo } from './invoice-demo';
import { PhoneFrame } from './phone-frame';
import { MaskedLines, Reveal } from './reveal';
import { AppScreen, shots } from './shot';
import { TipPicker } from './tip-picker';

/**
 * Propina y factura, con la imagen a la izquierda: el cobro pagado en la app (captura real,
 * con su código de factura) delante de la página de facturación que se llena sola con ese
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
            lines={['Propina en el mismo pago.', 'Factura con un código.']}
          />
          <Reveal className="mt-5 grid gap-6">
            <p className={lede}>{methods.tip.text}</p>
            <TipPicker />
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

        <div className="relative sm:pb-16 lg:col-span-7 lg:row-start-1 lg:pb-0 lg:pt-10">
          <Reveal className="sm:ml-[30%] lg:ml-[24%]">
            <BrowserFrame
              url="cobrale.mx/facturar"
              label="La página de facturación: el cliente escribe el código H3TZ8PWD, captura su RFC, régimen y uso del CFDI, y descarga su factura en PDF y XML"
            >
              <InvoiceDemo />
            </BrowserFrame>
          </Reveal>
          <Reveal className="relative -mt-16 ml-auto w-[46%] max-w-[14rem] sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:ml-0 sm:w-[40%] lg:-bottom-20 lg:w-[34%]" delay={0.15}>
            <PhoneFrame label="La app de Cóbrale con el cobro pagado: $165.00 por push al celular, y el código H3TZ8PWD para que el cliente pida su factura.">
              <AppScreen shot={shots.appCobroPagado} sizes="(min-width: 1024px) 220px, 40vw" />
            </PhoneFrame>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
