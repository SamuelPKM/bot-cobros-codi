import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChargeStatusPoller } from '@/features/charges/components/charge-status-poller';
import { CopyButton } from '@/shared/ui/copy-button';
import { primaryButton, secondaryButton } from '@/shared/ui/styles';
import type { PublicBusiness } from '../interfaces/public-business.interface';
import { peyConnection, REJECTION_HELP, timeAgo, type PeyConnection } from '../policies/pey-connection.policy';
import { BusinessSettingForm } from './business-setting-form';

const PEY_PORTAL = 'https://portal.pey.mx';

type StepState = 'done' | 'current' | 'todo' | 'problem';

/**
 * Asistente para conectar Cóbrale con pey: la API key (ya validada al
 * registrarse), los avisos de pago y una prueba que confirma que funcionan.
 */
export function ConnectPeyWizard({ business }: { business: PublicBusiness }) {
  const connection = peyConnection(business);
  const step2: StepState = connection.state === 'needs_secret' ? 'current' : 'done';
  const step3: StepState =
    connection.state === 'working'
      ? 'done'
      : connection.state === 'rejected'
        ? 'problem'
        : connection.state === 'waiting'
          ? 'current'
          : 'todo';
  const done = [true, step2 === 'done', step3 === 'done'].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Mientras se espera el primer aviso, la página se actualiza sola. */}
      <ChargeStatusPoller active={connection.state === 'waiting' || connection.state === 'rejected'} />

      <div className="rounded-2xl bg-white p-5 ring-1 ring-zinc-200/80 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold text-zinc-900">
            {done === 3 ? '¡Listo! Cóbrale y pey ya están conectados' : `Paso ${done + 1} de 3`}
          </p>
          <p className="text-sm text-zinc-500">{done} de 3 completos</p>
        </div>
        <div
          className="mt-3 h-2 rounded-full bg-zinc-100"
          role="progressbar"
          aria-label="Avance de la conexión con pey"
          aria-valuemin={0}
          aria-valuemax={3}
          aria-valuenow={done}
        >
          <div className="h-2 rounded-full bg-emerald-600 transition-all" style={{ width: `${(done / 3) * 100}%` }} />
        </div>
      </div>

      <ol className="flex flex-col gap-4">
        <Step number={1} state="done" title="Tu API key de pey">
          <p>
            Ya la registraste: termina en <span className="font-mono font-medium text-zinc-900">…{business.peyApiKeyLast4}</span>.
            Cóbrale cobra con ella, así el dinero llega directo a tu cuenta.
          </p>
          <Tip>
            Te recomendamos usar una API key <strong>solo para Cóbrale</strong>: en pey cada API key tiene un solo
            aviso de pago. Si la cambias, reemplázala en{' '}
            <Link href="/panel/ajustes" className="font-medium text-emerald-700 underline">
              Ajustes
            </Link>
            .
          </Tip>
          <Tip>
            Para cobrar con push, tu cuenta CoDi debe estar activa en pey (en <strong>Finanzas</strong>). Banxico tarda
            hasta 5 días hábiles en activarla.
          </Tip>
        </Step>

        <Step number={2} state={step2} title="Activa los avisos de pago">
          {connection.state === 'needs_secret' && connection.peyIsSending && (
            <Alert tone="amber">pey ya está intentando avisarte: solo falta pegar la clave secreta aquí abajo.</Alert>
          )}
          {step2 === 'done' ? (
            <>
              <p>Tu dirección de avisos y la clave secreta ya están guardadas.</p>
              <details className="rounded-xl border border-zinc-200 px-4 py-3">
                <summary className="cursor-pointer font-medium text-zinc-900">Ver la dirección o cambiar la clave</summary>
                <div className="mt-3 flex flex-col gap-3">
                <p>Así tus cobros cambian a «Pagado» en segundos. Se hace una sola vez:</p>
                <ol className="flex list-decimal flex-col gap-3 pl-5">
                  <li>
                    Copia tu dirección de avisos:
                    <span className="mt-1.5 block truncate rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800" title={business.webhookUrl}>
                      {business.webhookUrl}
                    </span>
                    <span className="mt-2 block">
                      <CopyButton text={business.webhookUrl} label="Copiar dirección" />
                    </span>
                  </li>
                  <li>
                    Entra a pey →{' '}
                    <a href={PEY_PORTAL} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-700 underline">
                      portal.pey.mx
                    </a>{' '}
                    → <strong>Desarrollador</strong> → el engrane ⚙️ de tu API key (la que termina en …{business.peyApiKeyLast4}) →{' '}
                    <strong>Crear Webhook</strong>, y pega la dirección.
                  </li>
                  <li>
                    pey te muestra una clave que empieza con <span className="font-mono">whsec_</span>. Cópiala completa y pégala
                    aquí:
                  </li>
                </ol>
                <div className="mt-1 max-w-md">
                  <BusinessSettingForm
                    section="webhook"
                    field="peyWebhookSecret"
                    label="Clave secreta de pey"
                    placeholder="whsec_…"
                    secret
                    submitLabel="Cambiar clave"
                  />
                </div>
                </div>
              </details>
            </>
          ) : (
            <>
            <p>Así tus cobros cambian a «Pagado» en segundos. Se hace una sola vez:</p>
            <ol className="flex list-decimal flex-col gap-3 pl-5">
              <li>
                Copia tu dirección de avisos:
                <span className="mt-1.5 block truncate rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800" title={business.webhookUrl}>
                  {business.webhookUrl}
                </span>
                <span className="mt-2 block">
                  <CopyButton text={business.webhookUrl} label="Copiar dirección" />
                </span>
              </li>
              <li>
                Entra a pey →{' '}
                <a href={PEY_PORTAL} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-700 underline">
                  portal.pey.mx
                </a>{' '}
                → <strong>Desarrollador</strong> → el engrane ⚙️ de tu API key (la que termina en …{business.peyApiKeyLast4}) →{' '}
                <strong>Crear Webhook</strong>, y pega la dirección.
              </li>
              <li>
                pey te muestra una clave que empieza con <span className="font-mono">whsec_</span>. Cópiala completa y pégala
                aquí:
              </li>
            </ol>
            <div className="mt-1 max-w-md">
              <BusinessSettingForm
                section="webhook"
                field="peyWebhookSecret"
                label="Clave secreta de pey"
                placeholder="whsec_…"
                secret
                submitLabel="Guardar y continuar"
              />
            </div>
            </>
          )}
        </Step>

        <Step number={3} state={step3} title="Prueba que funcione">
          <TestStatus connection={connection} />
        </Step>
      </ol>
    </div>
  );
}

function TestStatus({ connection }: { connection: PeyConnection }) {
  switch (connection.state) {
    case 'needs_secret':
      return <p>Cuando guardes la clave secreta, aquí comprobamos que los avisos lleguen.</p>;
    case 'working':
      return (
        <>
          <Alert tone="emerald">✅ Funciona: el último aviso de pey llegó {timeAgo(connection.at)}.</Alert>
          <Link href="/panel" className={`${secondaryButton} self-start`}>
            Ir al inicio
          </Link>
        </>
      );
    case 'rejected': {
      const help = REJECTION_HELP[connection.reason];
      return (
        <>
          <Alert tone="red">
            <strong className="block">{help.title}</strong>
            {help.fix} <span className="text-red-700/80">(Último intento {timeAgo(connection.at)}.)</span>
          </Alert>
          <p>En cuanto llegue un aviso correcto, este paso se marca solo.</p>
        </>
      );
    }
    case 'waiting':
      return (
        <>
          <p className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
            Esperando el primer aviso de pey… esta pantalla se actualiza sola.
          </p>
          <p>
            Haz un cobro de prueba de <strong>$0.01 por QR</strong>, escanéalo con la app de tu banco y págalo. Cuando pey
            nos avise, este paso se marca como listo.
          </p>
          <Link href="/panel/cobros/nuevo" target="_blank" className={`${primaryButton} self-start`}>
            Hacer un cobro de prueba
          </Link>
        </>
      );
  }
}

const BADGE: Record<StepState, string> = {
  done: 'bg-emerald-600 text-white',
  current: 'bg-white text-emerald-700 ring-2 ring-emerald-600',
  problem: 'bg-red-600 text-white',
  todo: 'bg-zinc-100 text-zinc-400',
};

const STATE_LABEL: Record<StepState, string> = {
  done: 'Listo',
  current: 'Paso actual',
  problem: 'Hay un problema',
  todo: 'Pendiente',
};

function Step({ number, state, title, children }: { number: number; state: StepState; title: string; children: ReactNode }) {
  return (
    <li
      className={`flex gap-4 rounded-2xl bg-white p-5 ring-1 sm:p-6 ${
        state === 'current' ? 'ring-emerald-600/40' : state === 'problem' ? 'ring-red-300' : 'ring-zinc-200/80'
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${BADGE[state]}`}
      >
        {state === 'done' ? '✓' : state === 'problem' ? '!' : number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 text-sm text-zinc-700">
        <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-zinc-900">
          {title}
          <span className="sr-only">:</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              state === 'done'
                ? 'bg-emerald-50 text-emerald-800'
                : state === 'problem'
                  ? 'bg-red-50 text-red-800'
                  : state === 'current'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-zinc-100 text-zinc-500'
            }`}
          >
            {STATE_LABEL[state]}
          </span>
        </h2>
        {children}
      </div>
    </li>
  );
}

function Tip({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-zinc-50 px-3 py-2.5 text-zinc-600">{children}</p>;
}

function Alert({ tone, children }: { tone: 'emerald' | 'amber' | 'red'; children: ReactNode }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-900',
    amber: 'bg-amber-50 text-amber-900',
    red: 'bg-red-50 text-red-900',
  }[tone];
  return (
    <p role="status" className={`rounded-xl px-4 py-3 ${colors}`}>
      {children}
    </p>
  );
}
