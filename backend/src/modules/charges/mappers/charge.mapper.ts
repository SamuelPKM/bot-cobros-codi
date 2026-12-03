import { centsToPesos } from '../../../shared/money/money';
import { DELIVERIES_SHOWN } from '../../invoicing/constants/invoicing.constants';
import { publicInvoiceStatus } from '../../invoicing/policies/invoice-status.policy';
import type { InvoiceCodeDelivery } from '../../invoicing/entities/invoice-code-delivery.entity';
import type { PublicDeliveryRecord } from '../../invoicing/interfaces/invoice-delivery.interfaces';
import type { Charge } from '../entities/charge.entity';
import { splitTotal } from '../policies/charge-tip.policy';
import type { PaymentAttempt } from '../entities/payment-attempt.entity';
import type {
  PublicAttempt,
  PublicCharge,
  PublicLink,
  PublicQr,
} from '../interfaces/public-charge.interface';

const iso = (date: Date | null): string | null =>
  date ? date.toISOString() : null;

export function toPublicAttempt(attempt: PaymentAttempt): PublicAttempt {
  return {
    id: attempt.id,
    kind: attempt.kind,
    status: attempt.status,
    expiresAt: iso(attempt.expiresAt),
    error: attempt.error,
    qrString: attempt.qrString,
    linkUrl: attempt.linkUrl,
  };
}

/** Últimos envíos del código, el más reciente primero, con el destino enmascarado. */
function toPublicDeliveries(
  deliveries: InvoiceCodeDelivery[] | undefined,
): PublicDeliveryRecord[] {
  return [...(deliveries ?? [])]
    .sort((a, b) => b.id - a.id)
    .slice(0, DELIVERIES_SHOWN)
    .map((d) => ({
      channel: d.channel,
      to: d.toMasked,
      sent: d.sent,
      automatic: d.automatic,
      at: d.createdAt.toISOString(),
    }));
}

/** Requiere `seller` y `attempts` cargados. */
export function toPublicCharge(charge: Charge): PublicCharge {
  return {
    id: charge.id,
    status: charge.status,
    amount: centsToPesos(charge.amountCents),
    subtotal: centsToPesos(
      splitTotal(charge.amountCents, charge.tipCents).subtotalCents,
    ),
    tip: centsToPesos(charge.tipCents),
    concept: charge.concept,
    payerPhone: charge.payerPhone,
    seller: { id: charge.sellerId, name: charge.seller?.name ?? '' },
    paidVia: charge.paidVia,
    paidAt: iso(charge.paidAt),
    createdAt: charge.createdAt.toISOString(),
    attempts: [...(charge.attempts ?? [])]
      .sort((a, b) => a.id - b.id)
      .map(toPublicAttempt),
    invoicing: charge.invoiceCode
      ? {
          code: charge.invoiceCode,
          status: publicInvoiceStatus(charge.invoiceStatus),
          deliveries: toPublicDeliveries(charge.invoiceDeliveries),
          creditNote: charge.creditNoteUuid
            ? { uuid: charge.creditNoteUuid }
            : null,
        }
      : null,
  };
}

export function toPublicLink(attempt: PaymentAttempt): PublicLink {
  return { url: attempt.linkUrl! };
}

export function toPublicQr(attempt: PaymentAttempt): PublicQr {
  return {
    qrString: attempt.qrString!,
    expiresAt: attempt.expiresAt!.toISOString(),
  };
}
