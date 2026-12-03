import { centsToPesos } from '../../../shared/money/money';
import {
  CREDIT_NOTE_PRODUCT_KEY,
  CREDIT_NOTE_RELATIONSHIP,
  CREDIT_NOTE_UNIT_KEY,
  GLOBAL_CUSTOMER,
  GLOBAL_USE,
  PUBLIC_PAYMENT_FORM,
  PUBLIC_PAYMENT_METHOD,
} from '../constants/invoicing.constants';
import type { CreateCreditNoteInput } from '../interfaces/facturapi-api.interface';

/**
 * Identificador de la nota para Facturapi (idempotency_key y external_id).
 * La primera nota de una venta es `cobrale-credit-<id>`; si la venta ya tuvo
 * otra (volvió a una global nueva), lleva consecutivo para no chocar.
 */
export function creditNoteExternalId(
  chargeId: number,
  priorNotes: number,
): string {
  return priorNotes === 0
    ? `cobrale-credit-${chargeId}`
    : `cobrale-credit-${chargeId}-${priorNotes + 1}`;
}

/**
 * El cuerpo de la nota de crédito que disminuye la global: a público en
 * general, relación 01 con el UUID de la global que contiene la venta y un
 * concepto por el subtotal (sin propina, IVA incluido a la tasa de la global).
 */
export function buildCreditNoteInput(args: {
  chargeId: number;
  code: string;
  subtotalCents: number;
  taxRate: number;
  globalUuid: string;
  zip: string;
  /** Notas válidas que esta venta ya tuvo antes. */
  priorNotes: number;
}): CreateCreditNoteInput {
  const id = creditNoteExternalId(args.chargeId, args.priorNotes);
  return {
    customer: { ...GLOBAL_CUSTOMER, zip: args.zip },
    use: GLOBAL_USE,
    paymentForm: PUBLIC_PAYMENT_FORM,
    paymentMethod: PUBLIC_PAYMENT_METHOD,
    relatedDocuments: [
      {
        relationship: CREDIT_NOTE_RELATIONSHIP,
        documents: [args.globalUuid],
      },
    ],
    item: {
      description: `Venta facturada al cliente (código ${args.code})`,
      productKey: CREDIT_NOTE_PRODUCT_KEY,
      unitKey: CREDIT_NOTE_UNIT_KEY,
      price: centsToPesos(args.subtotalCents),
      taxRate: args.taxRate,
    },
    idempotencyKey: id,
    externalId: id,
  };
}
