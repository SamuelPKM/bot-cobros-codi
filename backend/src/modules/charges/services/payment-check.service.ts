import { Injectable, Logger } from '@nestjs/common';
import { BusinessesService } from '../../businesses/services/businesses.service';
import type { PeyTransaction } from '../../pey/interfaces/pey-codi.interface';
import type { DueAttempt } from '../interfaces/charge-expiry.interface';
import type { RecordPaymentInput } from '../interfaces/record-payment.interface';
import {
  paymentFromLink,
  paymentFromTransaction,
} from '../mappers/pey-payment.mapper';
import { ChargeLifecycleService } from './charge-lifecycle.service';
import { ChargePaymentsService } from './charge-payments.service';

/** Cada cuánto se le pregunta a pey por un mismo intento vigente. */
export const OPEN_ATTEMPT_CHECK_INTERVAL_MS = 60_000;

/**
 * Pregunta a pey si un intento ya se pagó. El barrido lo usa de dos formas:
 * al vencer cada intento, y cada minuto con los intentos todavía vigentes,
 * para que aparezca "Pagado" aunque el webhook de pey no llegue.
 */
@Injectable()
export class PaymentCheckService {
  private readonly logger = new Logger(PaymentCheckService.name);
  /** Última consulta a pey por intento (una sola instancia de la API barre). */
  private readonly lastCheck = new Map<number, number>();

  constructor(
    private readonly businesses: BusinessesService,
    private readonly lifecycle: ChargeLifecycleService,
    private readonly payments: ChargePaymentsService,
  ) {}

  /**
   * Revisa con pey los intentos vigentes de los cobros pendientes, cada uno a
   * lo más una vez por OPEN_ATTEMPT_CHECK_INTERVAL_MS. Registra los pagos que
   * encuentre y devuelve cuántos. Un error con pey se anota y sigue con el
   * siguiente intento: nunca detiene el barrido.
   */
  async checkOpenAttempts(now = Date.now()): Promise<number> {
    let found = 0;
    const open = await this.lifecycle.listOpenAttempts();
    this.forget(new Set(open.map((a) => a.attemptId)));
    for (const attempt of open) {
      const last = this.lastCheck.get(attempt.attemptId);
      if (last !== undefined && now - last < OPEN_ATTEMPT_CHECK_INTERVAL_MS)
        continue;
      this.lastCheck.set(attempt.attemptId, now);
      try {
        const payment = await this.findPayment(attempt);
        if (!payment) continue;
        const { result } = await this.payments.recordPayment(payment);
        this.logger.log(
          `intento ${attempt.attemptId}: pago encontrado antes de vencer -> ${result}`,
        );
        found += 1;
      } catch (error) {
        this.logger.warn(
          `intento ${attempt.attemptId}: no se pudo revisar con pey: ${(error as Error).message}`,
        );
      }
    }
    return found;
  }

  /**
   * El pago de un intento según pey (con la API key de su negocio), o null.
   * Un push en duda sin transactionId no se puede consultar: se vence, y si
   * luego llega el webhook se liga por chargeId.
   */
  async findPayment(attempt: DueAttempt): Promise<RecordPaymentInput | null> {
    const { businessId } = attempt;
    const canCheck =
      (attempt.kind === 'qr' && attempt.qrId) ||
      (attempt.kind === 'link' && attempt.linkId) ||
      attempt.transactionId;
    if (!canCheck) return null;

    const pey = await this.businesses.peyFor(businessId);
    if (attempt.kind === 'link' && attempt.linkId) {
      const link = await pey.getPaymentLink(attempt.linkId);
      return link.status === 'paid'
        ? paymentFromLink(link, { businessId })
        : null;
    }
    let tx: PeyTransaction | null = null;
    if (attempt.kind === 'qr' && attempt.qrId) {
      const payments = await pey.listQrTransactions(attempt.qrId);
      tx = payments.find((p) => p.status === 'PAID') ?? null;
    } else if (attempt.transactionId) {
      const found = await pey.getTransaction(attempt.transactionId);
      tx = found.status === 'PAID' ? found : null;
    }
    return tx
      ? paymentFromTransaction(tx, attempt.kind, {
          businessId,
          qrId: attempt.qrId,
        })
      : null;
  }

  /** Olvida las consultas recientes (las pruebas reinician la base entre casos). */
  clear(): void {
    this.lastCheck.clear();
  }

  /** Que el mapa no crezca: solo guarda los intentos que siguen vigentes. */
  private forget(stillOpen: Set<number>): void {
    for (const id of this.lastCheck.keys())
      if (!stillOpen.has(id)) this.lastCheck.delete(id);
  }
}
