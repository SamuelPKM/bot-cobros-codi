import {
  Controller,
  HttpCode,
  HttpException,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../auth/decorators/public.decorator';
import { BusinessesService } from '../../businesses/services/businesses.service';
import type {
  VerifiedWebhook,
  WebhookResult,
} from '../interfaces/pey-webhook-event.interface';
import { PeyWebhookService } from '../services/pey-webhook.service';
import {
  PeyWebhookVerifier,
  WebhookRejectedException,
  type WebhookRejectionCode,
} from '../services/pey-webhook-verifier.service';

/**
 * Lo que sirve para diagnosticar una entrega, sin datos sensibles: su id,
 * hace cuánto la firmó pey (si el reloj no cuadra, se rechaza) y si traía firma.
 */
function delivery(req: Request): string {
  const header = (name: string) => {
    const value = req.headers[name];
    return typeof value === 'string' ? value : undefined;
  };
  const timestamp = Number(header('webhook-timestamp'));
  const age = Number.isFinite(timestamp)
    ? `${Math.round(Date.now() / 1000 - timestamp)} s`
    : 'sin timestamp';
  return `webhook-id=${header('webhook-id') ?? 'ninguno'}, firmado hace ${age}, firma ${header('webhook-signature') ? 'presente' : 'ausente'}`;
}

/**
 * Público: no lleva Bearer token; lo autentica la firma de pey.
 * Cada negocio registra en pey su propia URL: /webhooks/pey/:slug.
 */
@Public()
@Controller('webhooks')
export class PeyWebhookController {
  private readonly logger = new Logger(PeyWebhookController.name);

  constructor(
    private readonly verifier: PeyWebhookVerifier,
    private readonly businesses: BusinessesService,
    private readonly webhooks: PeyWebhookService,
  ) {}

  @Post('pey/:slug')
  @HttpCode(200)
  async receive(
    @Param('slug') slug: string,
    @Req() req: RawBodyRequest<Request>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true; result: WebhookResult } | { ok: false }> {
    const target = await this.businesses.webhookTarget(slug);
    if (!target) {
      // Solo el inicio del slug: basta para reconocerlo y no expone la URL completa.
      this.logger.warn(
        `aviso de pey rechazado (404): no hay negocio con la dirección …/${slug.slice(0, 4)}… ${delivery(req)}`,
      );
      throw new NotFoundException();
    }

    // 401 (firma) y 503 (el negocio aún no registra su secreto) salen como
    // excepciones HTTP; antes se anota el motivo, sin el secreto ni la firma.
    let verified: VerifiedWebhook;
    try {
      verified = this.verifier.verify(target.secret, req.rawBody, req.headers);
    } catch (error) {
      const reason =
        error instanceof WebhookRejectedException
          ? error.reason
          : (error as Error).message;
      const status = error instanceof HttpException ? error.getStatus() : 500;
      this.logger.warn(
        `aviso de pey rechazado (${status}) para el negocio ${target.businessId}: ${reason}. ${delivery(req)}`,
      );
      await this.recordDelivery(
        target.businessId,
        error instanceof WebhookRejectedException
          ? error.code
          : status === 503
            ? 'no_secret'
            : 'malformed',
      );
      throw error;
    }
    await this.recordDelivery(target.businessId, null);
    try {
      return {
        ok: true,
        result: await this.webhooks.handle(target.businessId, verified),
      };
    } catch (error) {
      // 500: pey reintentará la entrega; marcar pagado es idempotente.
      this.logger.error(
        `negocio ${target.businessId} ${verified.id} ${verified.event.type ?? ''} falló: ${(error as Error).message}`,
      );
      res.status(500);
      return { ok: false };
    }
  }

  /** Anotarlo es solo para el asistente: si falla, no cambia lo que se le responde a pey. */
  private async recordDelivery(
    businessId: number,
    rejection: WebhookRejectionCode | null,
  ): Promise<void> {
    try {
      await this.businesses.recordWebhookDelivery(businessId, rejection);
    } catch (error) {
      this.logger.warn(
        `no se pudo anotar el aviso del negocio ${businessId}: ${(error as Error).message}`,
      );
    }
  }
}
