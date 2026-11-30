import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { splitTotal } from '../../charges/policies/charge-tip.policy';
import type { User } from '../../users/entities/user.entity';
import { WhatsAppClient } from '../../whatsapp/services/whatsapp-client.service';
import {
  DELIVERIES_PER_CHARGE_PER_HOUR,
  DELIVERIES_PER_USER_PER_HOUR,
  DELIVERY_BAD_EMAIL,
  DELIVERY_BAD_PHONE,
  DELIVERY_EMAIL_FAILED,
  DELIVERY_EMAIL_UNAVAILABLE,
  DELIVERY_NO_CODE,
  DELIVERY_PORTAL_MISSING,
  DELIVERY_TOO_MANY,
  DELIVERY_WHATSAPP_LANGUAGE,
  INVOICE_DELIVERY_SETTINGS,
} from '../constants/invoicing.constants';
import type { SendInvoiceCodeDto } from '../dto/send-invoice-code.dto';
import type {
  DeliveryChannel,
  InvoiceDeliverySettings,
  PublicDelivery,
} from '../interfaces/invoice-delivery.interfaces';
import { InvoiceMailer } from '../mail/invoice-mailer';
import {
  hashDestination,
  maskEmail,
  maskPhone,
  normalizeEmail,
  normalizeMxPhone,
} from '../policies/delivery-destination.policy';
import {
  formatMoney,
  invoiceEmail,
  invoiceEmailSubject,
  invoiceMessage,
  invoicePortalUrl,
  whatsappFallbackUrl,
} from '../policies/invoice-delivery-message.policy';

interface ChargeRow {
  id: number;
  business_id: number;
  seller_id: number;
  status: string;
  payer_phone: string | null;
  amount_cents: number;
  tip_cents: number;
  invoice_code: string | null;
  business_name: string;
}

/** Cobro pagado con código, listo para armar el mensaje. */
interface Sendable {
  chargeId: number;
  businessId: number;
  businessName: string;
  code: string;
  subtotalCents: number;
  url: string;
  message: string;
}

interface Destination {
  channel: DeliveryChannel;
  /** Celular de 10 dígitos o correo, ya normalizados. */
  normalized: string;
  masked: string;
}

/**
 * Manda el código de facturación al cliente por WhatsApp (plantilla de Meta, con
 * respaldo wa.me) o por correo (SES). Registra cada envío sin guardar el
 * destino completo. Nunca reintenta un POST a Meta ni a SES.
 */
@Injectable()
export class InvoiceCodeDeliveryService {
  private readonly logger = new Logger(InvoiceCodeDeliveryService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(INVOICE_DELIVERY_SETTINGS)
    private readonly settings: InvoiceDeliverySettings,
    @Inject(WhatsAppClient) private readonly whatsapp: WhatsAppClient | null,
    private readonly mailer: InvoiceMailer,
  ) {}

  /** Envío pedido por una persona del equipo. */
  async send(
    user: User,
    chargeId: number,
    dto: SendInvoiceCodeDto,
  ): Promise<{ delivery: PublicDelivery }> {
    const portalUrl = this.settings.portalUrl;
    if (!portalUrl)
      throw new ServiceUnavailableException(DELIVERY_PORTAL_MISSING);

    const charge = await this.findCharge(chargeId);
    if (
      !charge ||
      charge.business_id !== user.businessId ||
      (user.role !== 'admin' && charge.seller_id !== user.id)
    )
      throw new NotFoundException('No existe ese cobro');
    if (charge.status !== 'paid' || !charge.invoice_code)
      throw new ConflictException(DELIVERY_NO_CODE);

    if (dto.channel === 'email' && !this.settings.sesFrom)
      throw new ServiceUnavailableException(DELIVERY_EMAIL_UNAVAILABLE);
    const destination = destinationOf(dto);

    const sendable = toSendable(charge, charge.invoice_code, portalUrl);
    const deliveryId = await this.reserve(sendable, destination, {
      automatic: false,
      userId: user.id,
    });

    return {
      delivery:
        destination.channel === 'whatsapp'
          ? await this.deliverWhatsapp(sendable, destination, deliveryId)
          : await this.deliverEmail(sendable, destination, deliveryId),
    };
  }

  /**
   * Al pagarse un cobro por push: manda la plantilla al celular del pagador sin
   * bloquear a quien llama. Un fallo solo se registra.
   */
  sendAutomaticInBackground(chargeId: number): void {
    this.sendAutomatic(chargeId).catch((error: unknown) => {
      this.logger.warn(
        `cobro ${chargeId}: falló el envío automático del código: ${safeMessage(error)}`,
      );
    });
  }

  /**
   * Envío automático por WhatsApp. No hace nada sin plantilla, WhatsApp o
   * liga del portal, ni si el cobro no tiene código o celular del pagador, ni
   * si ya hubo un envío automático.
   */
  async sendAutomatic(chargeId: number): Promise<void> {
    const portalUrl = this.settings.portalUrl;
    if (!portalUrl || !this.settings.whatsappTemplate || !this.whatsapp) return;
    const charge = await this.findCharge(chargeId);
    if (
      !charge ||
      charge.status !== 'paid' ||
      !charge.invoice_code ||
      !charge.payer_phone
    )
      return;

    const phone = charge.payer_phone.trim();
    const destination: Destination = {
      channel: 'whatsapp',
      normalized: phone,
      masked: maskPhone(phone),
    };
    const sendable = toSendable(charge, charge.invoice_code, portalUrl);
    const deliveryId = await this.reserve(sendable, destination, {
      automatic: true,
      userId: null,
    });
    if (deliveryId === null) return;
    await this.deliverWhatsapp(sendable, destination, deliveryId);
  }

  private async deliverWhatsapp(
    sendable: Sendable,
    destination: Destination,
    deliveryId: number | null,
  ): Promise<PublicDelivery> {
    const base = { channel: 'whatsapp' as const, to: destination.masked };
    const template = this.settings.whatsappTemplate;
    let error: string;
    if (template && this.whatsapp) {
      try {
        // Meta recibe los celulares de México como 52 + 10 dígitos.
        await this.whatsapp.sendTemplate(
          `52${destination.normalized}`,
          template,
          DELIVERY_WHATSAPP_LANGUAGE,
          [
            sendable.businessName,
            formatMoney(sendable.subtotalCents),
            sendable.url,
            sendable.code,
          ],
        );
        await this.finish(deliveryId, true, null);
        return { ...base, sent: true };
      } catch (cause) {
        this.logger.warn(
          `cobro ${sendable.chargeId}: Meta no aceptó la plantilla: ${safeMessage(cause)}`,
        );
        error = 'Meta no aceptó la plantilla';
      }
    } else {
      error = 'Sin plantilla de WhatsApp';
    }
    await this.finish(deliveryId, false, error);
    return {
      ...base,
      sent: false,
      fallbackUrl: whatsappFallbackUrl(
        destination.normalized,
        sendable.message,
      ),
    };
  }

  private async deliverEmail(
    sendable: Sendable,
    destination: Destination,
    deliveryId: number | null,
  ): Promise<PublicDelivery> {
    const { text, html } = invoiceEmail(sendable);
    try {
      await this.mailer.send({
        from: this.settings.sesFrom!,
        to: destination.normalized,
        subject: invoiceEmailSubject(sendable.businessName),
        text,
        html,
      });
    } catch (cause) {
      // El mensaje de SES puede traer el correo: solo se registra el tipo de error.
      this.logger.warn(
        `cobro ${sendable.chargeId}: SES no aceptó el correo (${(cause as Error).name})`,
      );
      await this.finish(deliveryId, false, 'SES no aceptó el correo');
      throw new ServiceUnavailableException(DELIVERY_EMAIL_FAILED);
    }
    await this.finish(deliveryId, true, null);
    return { channel: 'email', to: destination.masked, sent: true };
  }

  /**
   * Aparta el envío en la tabla antes de mandarlo, con un lock por cobro y por
   * persona: así los límites por hora no se rebasan con envíos simultáneos.
   * Devuelve el id del registro, o null si es automático y ya hubo uno.
   */
  private reserve(
    sendable: Sendable,
    destination: Destination,
    by: { automatic: boolean; userId: number | null },
  ): Promise<number | null> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `invoice-delivery-charge:${sendable.chargeId}`,
      ]);
      if (by.automatic) {
        const existing = await manager.query<unknown[]>(
          `SELECT 1 FROM invoice_code_deliveries WHERE charge_id = $1 AND automatic`,
          [sendable.chargeId],
        );
        if (existing.length > 0) return null;
      } else {
        await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
          `invoice-delivery-user:${by.userId}`,
        ]);
        await this.assertWithinLimits(manager, sendable.chargeId, by.userId);
      }
      const [row] = await manager.query<{ id: number }[]>(
        `INSERT INTO invoice_code_deliveries
           (charge_id, business_id, channel, to_masked, to_hash, automatic, sent_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [
          sendable.chargeId,
          sendable.businessId,
          destination.channel,
          destination.masked,
          hashDestination(destination.normalized),
          by.automatic,
          by.userId,
        ],
      );
      return row.id;
    });
  }

  private async assertWithinLimits(
    manager: EntityManager,
    chargeId: number,
    userId: number | null,
  ): Promise<void> {
    const [counts] = await manager.query<
      { per_charge: string; per_user: string }[]
    >(
      `SELECT count(*) FILTER (WHERE charge_id = $1) AS per_charge,
              count(*) FILTER (WHERE sent_by_user_id = $2) AS per_user
         FROM invoice_code_deliveries
        WHERE created_at > now() - interval '1 hour'
          AND (charge_id = $1 OR sent_by_user_id = $2)`,
      [chargeId, userId],
    );
    if (
      Number(counts.per_charge) >= DELIVERIES_PER_CHARGE_PER_HOUR ||
      Number(counts.per_user) >= DELIVERIES_PER_USER_PER_HOUR
    )
      throw new HttpException(DELIVERY_TOO_MANY, HttpStatus.TOO_MANY_REQUESTS);
  }

  private async finish(
    deliveryId: number | null,
    sent: boolean,
    error: string | null,
  ): Promise<void> {
    if (deliveryId === null) return;
    await this.dataSource.query(
      `UPDATE invoice_code_deliveries SET sent = $2, error = $3 WHERE id = $1`,
      [deliveryId, sent, error],
    );
  }

  private async findCharge(chargeId: number): Promise<ChargeRow | null> {
    const rows = await this.dataSource.query<ChargeRow[]>(
      `SELECT c.id, c.business_id, c.seller_id, c.status, c.payer_phone,
              c.amount_cents, c.tip_cents, c.invoice_code, b.name AS business_name
         FROM charges c JOIN businesses b ON b.id = c.business_id
        WHERE c.id = $1`,
      [chargeId],
    );
    return rows[0] ?? null;
  }
}

function toSendable(
  charge: ChargeRow,
  code: string,
  portalUrl: string,
): Sendable {
  const subtotalCents = splitTotal(
    charge.amount_cents,
    charge.tip_cents,
  ).subtotalCents;
  const url = invoicePortalUrl(portalUrl, code);
  return {
    chargeId: charge.id,
    businessId: charge.business_id,
    businessName: charge.business_name,
    code,
    subtotalCents,
    url,
    message: invoiceMessage({
      businessName: charge.business_name,
      subtotalCents,
      url,
      code,
    }),
  };
}

function destinationOf(dto: SendInvoiceCodeDto): Destination {
  if (dto.channel === 'whatsapp') {
    const phone = normalizeMxPhone(dto.to);
    if (!phone) throw new UnprocessableEntityException(DELIVERY_BAD_PHONE);
    return { channel: 'whatsapp', normalized: phone, masked: maskPhone(phone) };
  }
  const email = normalizeEmail(dto.to);
  if (!email) throw new UnprocessableEntityException(DELIVERY_BAD_EMAIL);
  return { channel: 'email', normalized: email, masked: maskEmail(email) };
}

/** Mensaje de un error sin números largos (celulares). */
function safeMessage(error: unknown): string {
  return ((error as Error).message ?? String(error)).replace(/\d{10,}/g, '***');
}
