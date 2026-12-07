import type { ReactNode } from 'react';
import { InvoiceCodeSender } from '@/features/invoicing/components/invoice-code-sender';
import { formatDateTime, formatMoney, formatPhone } from '@/shared/format/format';
import { Card } from '@/shared/ui/card';
import { CopyButton } from '@/shared/ui/copy-button';
import type { PublicAttempt, PublicCharge } from '../interfaces/public-charge.interface';
import { activeLink, activeQr, isWaitingPayment, kindLabel } from '../policies/charge-view.policy';
import { qrDataUrl } from '../services/qr-image.service';
import type { AttemptStatus } from '../types/charge.types';
import { ChargeStatusBadge } from './charge-status-badge';
import { ChargeStatusPoller } from './charge-status-poller';
import { FallbackButtons } from './fallback-buttons';
import { TIPS_ENABLED } from '@/shared/config/features';

const ATTEMPT_STATUS: Record<AttemptStatus, { label: string; dot: string }> = {
  sending: { label: 'Enviando', dot: 'bg-sky-500' },
  pending: { label: 'Esperando el pago', dot: 'bg-amber-500' },
  unknown: { label: 'Sin confirmar', dot: 'bg-amber-500' },
  paid: { label: 'Pagado', dot: 'bg-emerald-500' },
  expired: { label: 'Venció', dot: 'bg-zinc-400' },
  failed: { label: 'No se pudo enviar', dot: 'bg-red-500' },
};

/** Un cobro: lo que se cobra y cómo va (izquierda) y lo que hay que hacer ahora (derecha). */
export async function ChargeDetail({ charge }: { charge: PublicCharge }) {
  const waiting = isWaitingPayment(charge);
  const qr = activeQr(charge);
  const link = activeLink(charge);
  const qrImage = qr ? await qrDataUrl(qr.qrString) : null;
  const hasActions = Boolean(qrImage || link || waiting || (charge.status === 'paid' && charge.invoicing));

  return (
    <div className={`grid items-start gap-6 ${hasActions ? 'lg:grid-cols-[minmax(0,1fr)_22rem]' : ''}`}>
      <ChargeStatusPoller active={waiting} />

      <div className="flex min-w-0 flex-col gap-6">
        <section aria-label="Cobro" className="rounded-2xl bg-white p-6 ring-1 ring-zinc-200/80">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-4xl font-semibold tracking-tight tabular-nums text-zinc-900">
              {formatMoney(charge.amount)}
            </span>
            <ChargeStatusBadge status={charge.status} />
          </div>
          {TIPS_ENABLED && charge.tip > 0 && (
            <p className="mt-1 text-sm text-zinc-500">
              Cobro {formatMoney(charge.subtotal)} · Propina {formatMoney(charge.tip)}
            </p>
          )}
          <p className="mt-2 text-lg text-zinc-800">{charge.concept ?? 'Sin concepto'}</p>

          {charge.status === 'paid' && charge.paidAt && (
            <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              ✅ Pagado el {formatDateTime(charge.paidAt)}
              {charge.paidVia ? ` (${kindLabel(charge.paidVia)})` : ''}
            </p>
          )}
          {waiting && (
            <p role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
              Esperando el pago… esta pantalla se actualiza sola.
            </p>
          )}

          <dl className="mt-6 grid gap-4 border-t border-zinc-100 pt-5 text-sm sm:grid-cols-3">
            <Fact label="Cliente">{charge.payerPhone ? formatPhone(charge.payerPhone) : 'Sin celular'}</Fact>
            <Fact label="Cobró">{charge.seller.name}</Fact>
            <Fact label="Creado">{formatDateTime(charge.createdAt)}</Fact>
          </dl>
        </section>

        {charge.attempts.length > 0 && (
          <Card title="Intentos de cobro" titleId="attempts-title" subtitle="Cada forma en que se le pidió el pago al cliente.">
            <ol className="relative flex flex-col gap-5 border-l border-zinc-200 pl-5">
              {charge.attempts.map((attempt) => (
                <AttemptItem key={attempt.id} attempt={attempt} />
              ))}
            </ol>
          </Card>
        )}
      </div>

      {hasActions && (
        <div className="flex flex-col gap-6 lg:sticky lg:top-10">
          {charge.status === 'paid' && charge.invoicing?.status === 'invoiced' && (
            <Card title="Factura" titleId="invoice-title">
              <p className="text-sm text-zinc-700">
                Tu cliente ya tiene su factura.
                {charge.invoicing.creditNote ? ' (se descontó de la factura global con una nota de crédito)' : ''}
              </p>
            </Card>
          )}

          {charge.status === 'paid' && charge.invoicing && charge.invoicing.status !== 'invoiced' && (
            <Card title="¿Tu cliente quiere factura?" titleId="invoice-title">
              {charge.invoicing.status === 'in_global' && (
                <p className="mb-3 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                  Esta venta va en la factura global del día. Si tu cliente pide su factura en los próximos 3 meses, Cóbrale ajusta la
                  global sola.
                </p>
              )}
              <p className="text-sm text-zinc-600">Dale este código para que la pida:</p>
              <p className="my-3 font-mono text-3xl font-semibold tracking-wider text-zinc-900">
                {charge.invoicing.code}
              </p>
              <div className="flex flex-col gap-3">
                <CopyButton text={charge.invoicing.code} label="Copiar código" />
                <InvoiceCodeSender
                  chargeId={charge.id}
                  payerPhone={charge.payerPhone}
                  deliveries={charge.invoicing.deliveries}
                />
              </div>
            </Card>
          )}

          {qrImage && (
            <Card
              title="QR para escanear"
              titleId="qr-title"
              subtitle={qr?.expiresAt ? `Vence a las ${formatDateTime(qr.expiresAt)}` : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el servidor */}
              <img
                src={qrImage}
                alt={`QR CoDi para pagar ${formatMoney(charge.amount)}`}
                width={280}
                height={280}
                className="mx-auto w-full max-w-72 rounded-xl border border-zinc-100"
              />
            </Card>
          )}

          {link && (
            <Card title="Liga de pago" titleId="link-title" subtitle="Mándala por WhatsApp o donde quieras.">
              <p className="mb-3 truncate rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700" title={link}>
                {link}
              </p>
              <CopyButton text={link} />
            </Card>
          )}

          {waiting && (
            <Card title="¿No le llegó a tu cliente?" titleId="fallback-title" subtitle="Es el mismo cobro: no se cobra dos veces.">
              <FallbackButtons chargeId={charge.id} />
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-zinc-900">{children}</dd>
    </div>
  );
}

function AttemptItem({ attempt }: { attempt: PublicAttempt }) {
  const status = ATTEMPT_STATUS[attempt.status];
  return (
    <li className="relative">
      <span
        aria-hidden="true"
        className={`absolute top-1.5 -left-[1.6rem] h-2.5 w-2.5 rounded-full ring-4 ring-white ${status.dot}`}
      />
      <p className="text-sm font-medium text-zinc-900">
        {kindLabel(attempt.kind)} · <span className="font-normal text-zinc-600">{status.label}</span>
      </p>
      {attempt.expiresAt && attempt.status !== 'paid' && (
        <p className="text-xs text-zinc-500">Vence a las {formatDateTime(attempt.expiresAt)}</p>
      )}
      {attempt.error && <p className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{attempt.error}</p>}
    </li>
  );
}
