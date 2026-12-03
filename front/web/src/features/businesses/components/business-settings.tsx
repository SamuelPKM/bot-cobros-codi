import type { ReactNode } from 'react';
import { CopyButton } from '@/shared/ui/copy-button';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { BusinessSettingForm } from './business-setting-form';
import { BusinessTypeForm } from './business-type-form';
import { LogoSettings } from './logo-settings';
import { ScrollToSection } from './scroll-to-section';

/** Ajustes del negocio (solo admin): nombre, API key de pey y avisos de pago. */
export function BusinessSettings({ business }: { business: PublicBusiness }) {
  return (
    <section aria-labelledby="business-title" className="flex flex-col gap-6">
      <h2 id="business-title" className="text-lg font-semibold text-zinc-900">
        Negocio
      </h2>
      <BusinessProfile business={business} />
      <PaymentNotices business={business} />
    </section>
  );
}

/** Logo, nombre y API key de pey. En Ajustes va en su propia pestaña. */
export function BusinessProfile({ business }: { business: PublicBusiness }) {
  return (
    <div className="flex flex-col gap-8">

      <LogoSettings
        businessName={business.name}
        logoVersion={business.logoVersion}
        enabled={business.logosEnabled}
      />

      <BusinessSettingForm
        section="name"
        field="name"
        label="Nombre del negocio"
        defaultValue={business.name}
        hint="Es lo que ve tu cliente en la solicitud de pago de su banco."
        submitLabel="Guardar nombre"
      />

      <BusinessTypeForm businessType={business.businessType} />

      <BusinessSettingForm
        section="apiKey"
        field="peyApiKey"
        label={`API key de pey (la actual termina en …${business.peyApiKeyLast4})`}
        secret
        hint="Solo si la cambiaste en pey. La revisamos con pey antes de guardarla."
        submitLabel="Reemplazar API key"
      />
    </div>
  );
}

const peyLink = (
  <a
    href="https://portal.pey.mx"
    target="_blank"
    rel="noopener noreferrer"
    className="font-medium text-emerald-700 underline"
  >
    portal.pey.mx
  </a>
);

function secretForm() {
  return (
    <BusinessSettingForm
      section="webhook"
      field="peyWebhookSecret"
      label="Clave secreta de pey"
      placeholder="whsec_…"
      secret
      submitLabel="Guardar"
    />
  );
}

/** Avisos de pago: guía paso a paso para conectar Cóbrale con pey. */
export function PaymentNotices({ business }: { business: PublicBusiness }) {
  const ready = business.webhookConfigured;
  const steps: { title: string; body: ReactNode }[] = [
    {
      title: 'Copia tu dirección de avisos',
      body: (
        <div className="flex flex-col gap-2">
          <p className="break-all rounded bg-zinc-50 px-3 py-2 text-sm">{business.webhookUrl}</p>
          <div>
            <CopyButton text={business.webhookUrl} label="Copiar dirección" />
          </div>
        </div>
      ),
    },
    {
      title: 'Entra a pey',
      body: <p>Abre {peyLink} e inicia sesión con la cuenta de tu negocio.</p>,
    },
    {
      title: 'Ve a Desarrollador',
      body: (
        <p>
          En el menú de pey entra a «Desarrollador». Busca tu API key (la misma que pusiste en
          Cóbrale, termina en …{business.peyApiKeyLast4}) y toca el engrane ⚙️.
        </p>
      ),
    },
    {
      title: 'Crea el aviso',
      body: <p>Pega la dirección que copiaste y toca «Crear Webhook».</p>,
    },
    {
      title: 'Copia la clave secreta',
      body: <p>pey te mostrará una clave que empieza con whsec_. Cópiala completa.</p>,
    },
    { title: 'Pégala aquí', body: secretForm() },
  ];

  return (
    <section id="avisos-de-pago" aria-labelledby="avisos-title" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h3
          id="avisos-title"
          tabIndex={-1}
          className="text-base font-semibold text-zinc-900 outline-none"
        >
          Avisos de pago
        </h3>
        <ScrollToSection sectionId="avisos-de-pago" headingId="avisos-title" />
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            ready ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
          }`}
        >
          {ready ? '✅ Listo' : 'Pendiente'}
        </span>
      </div>
      {ready ? (
        <>
          <p className="text-sm text-zinc-700">
            Listo. pey le avisa a Cóbrale cada pago al instante. Haz un cobro de $0.01 a tu celular
            para probarlo.
          </p>
          <details className="rounded-lg border border-zinc-200 p-3 text-sm">
            <summary className="cursor-pointer font-medium text-zinc-900">
              Cambiar la clave secreta
            </summary>
            <div className="mt-3">{secretForm()}</div>
          </details>
        </>
      ) : (
        <>
          <p className="text-sm text-zinc-700">
            Conecta Cóbrale con pey para que tus cobros se marquen como pagados en segundos. Solo
            se hace una vez.
          </p>
          <ol className="flex flex-col gap-4">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold text-white"
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-zinc-700">
                  <p className="text-base font-medium text-zinc-900">{step.title}</p>
                  {step.body}
                </div>
              </li>
            ))}
          </ol>
          <p className="text-xs text-zinc-600">
            ¿Esa API key ya tenía un aviso para otro sistema? En pey cada API key tiene uno solo:
            crea una API key nueva para Cóbrale y cámbiala arriba.
          </p>
        </>
      )}
    </section>
  );
}
