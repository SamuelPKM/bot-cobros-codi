import type { ReactNode } from 'react';
import { ScrollToSection } from '@/features/businesses/components/scroll-to-section';
import type { InvoicingSettings as Settings } from '../interfaces/invoicing-settings.interface';
import { InvoicingCertificateForm } from './invoicing-certificate-form';
import { InvoicingLegalForm } from './invoicing-legal-form';
import { InvoicingProductForm } from './invoicing-product-form';

const DONE = 'text-sm font-medium text-emerald-700';
const PENDING = 'text-sm text-zinc-600';

function Step({
  number,
  title,
  status,
  children,
}: {
  number: number;
  title: string;
  status?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold text-white"
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm text-zinc-700">
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="text-base font-medium text-zinc-900">{title}</p>
          {status}
        </div>
        {children}
      </div>
    </li>
  );
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { dateStyle: 'long', timeZone: 'UTC' });

/** Facturación (solo admin): datos fiscales, certificado y qué se factura. */
export function InvoicingSettings({ invoicing }: { invoicing: Settings }) {
  const { available, mode, legal, certificate, manifesto, ready, pendingSteps } = invoicing;
  const isTest = mode === 'test';
  const status = !ready ? 'Pendiente' : isTest ? '✅ Lista (modo de pruebas)' : '✅ Lista';

  return (
    <section id="facturacion" aria-labelledby="facturacion-title" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h3
          id="facturacion-title"
          tabIndex={-1}
          className="text-base font-semibold text-zinc-900 outline-none"
        >
          Facturación
        </h3>
        <ScrollToSection sectionId="facturacion" headingId="facturacion-title" />
        {available && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              ready ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
            }`}
          >
            {status}
          </span>
        )}
      </div>

      {!available ? (
        <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700">
          La facturación todavía no está disponible.
        </p>
      ) : (
        <>
          <p className="text-sm text-zinc-700">
            Cuando tu cliente pague, Cóbrale le da un código para que pida su factura. Para timbrar
            en tu nombre necesitamos tus datos fiscales y tu certificado de sello digital (CSD).
          </p>
          {isTest && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Modo de pruebas: las facturas no tienen validez ante el SAT.
            </p>
          )}
          {pendingSteps.length > 0 && (
            <p className="text-sm font-medium text-zinc-900">Te falta: {pendingSteps.join(', ')}</p>
          )}

          <ol className="flex flex-col gap-5">
            <Step
              number={1}
              title="Tus datos fiscales"
              status={legal && <span className={DONE}>✓ Listo</span>}
            >
              <InvoicingLegalForm legal={legal} />
            </Step>

            <Step
              number={2}
              title="Tu certificado de sello digital (CSD)"
              status={certificate.uploaded && <span className={DONE}>✓ Certificado cargado</span>}
            >
              <p>
                Lo descargas del portal del SAT con tu e.firma (CertiSAT). Son dos archivos y una
                contraseña. No es tu e.firma: es otro certificado.
              </p>
              <p className="text-xs text-zinc-600">
                Cóbrale no guarda tus archivos ni tu contraseña: los envía directo al servicio de
                timbrado.
              </p>
              {!legal && (
                <p className="rounded-lg bg-zinc-100 px-3 py-2 text-zinc-700">
                  Primero guarda tus datos fiscales.
                </p>
              )}
              {certificate.uploaded ? (
                <>
                  {certificate.expiresAt && <p>Vigente hasta el {dateOf(certificate.expiresAt)}.</p>}
                  <details className="rounded-lg border border-zinc-200 p-3">
                    <summary className="cursor-pointer font-medium text-zinc-900">
                      Cambiar certificado
                    </summary>
                    <div className="mt-3">
                      <InvoicingCertificateForm disabled={!legal} />
                    </div>
                  </details>
                </>
              ) : (
                <InvoicingCertificateForm disabled={!legal} />
              )}
            </Step>

            <Step
              number={3}
              title="Firma la carta manifiesto"
              status={
                manifesto.signed === true ? (
                  <span className={DONE}>✓ Firmada</span>
                ) : manifesto.signed === false ? (
                  <span className={PENDING}>Pendiente</span>
                ) : (
                  <span className={PENDING}>Se revisa después de subir tu certificado</span>
                )
              }
            >
              <p>Es un requisito del SAT. Se firma con tu e.firma (FIEL), no con el CSD.</p>
              {isTest && (
                <p className="text-xs text-zinc-600">
                  En modo de pruebas este paso es opcional.
                </p>
              )}
              <p>
                <a
                  href={manifesto.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-700 underline"
                >
                  Firmar carta manifiesto
                </a>
              </p>
            </Step>

            <Step number={4} title="Qué se factura" status={ready && <span className={DONE}>✓ Listo</span>}>
              <InvoicingProductForm invoicing={invoicing} />
            </Step>
          </ol>
        </>
      )}
    </section>
  );
}
