import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Webhook } from 'standardwebhooks';
import type {
  PeyWebhookEvent,
  VerifiedWebhook,
} from '../interfaces/pey-webhook-event.interface';

type Headers = Record<string, string | string[] | undefined>;

/** Por qué se rechazó un aviso, en una palabra (se guarda en el negocio para el asistente). */
export type WebhookRejectionCode =
  'signature' | 'timestamp' | 'no_secret' | 'malformed';

/**
 * Rechazo de un webhook: a pey le responde igual que antes ('Firma inválida'),
 * pero `reason` dice el motivo real, para los registros del servidor.
 */
export class WebhookRejectedException extends UnauthorizedException {
  constructor(
    readonly reason: string,
    readonly code: WebhookRejectionCode,
  ) {
    super('Firma inválida');
  }
}

/**
 * Verifica la firma Standard Webhooks de pey sobre el cuerpo CRUDO (los bytes
 * exactos que llegaron), nunca sobre el JSON re-serializado. También rechaza
 * entregas con un timestamp de más de 5 minutos (anti-replay).
 *
 * Cada negocio tiene su propia API key y, por lo tanto, su propio secreto: se
 * verifica con el del negocio al que va dirigido el webhook.
 */
export class PeyWebhookVerifier {
  verify(
    secret: string | null,
    rawBody: Buffer | undefined,
    headers: Headers,
  ): VerifiedWebhook {
    if (!secret) {
      throw new ServiceUnavailableException(
        'Este negocio aún no registra el secreto de su webhook de pey',
      );
    }
    const id = headers['webhook-id'];
    if (!rawBody)
      throw new WebhookRejectedException('llegó sin cuerpo', 'malformed');
    if (typeof id !== 'string')
      throw new WebhookRejectedException(
        'llegó sin el header webhook-id',
        'malformed',
      );

    try {
      const event = new Webhook(secret).verify(rawBody.toString('utf8'), {
        'webhook-id': id,
        'webhook-timestamp': String(headers['webhook-timestamp'] ?? ''),
        'webhook-signature': String(headers['webhook-signature'] ?? ''),
      }) as PeyWebhookEvent;
      return { id, event };
    } catch (error) {
      // La librería dice si fue la firma o el timestamp (más de 5 minutos).
      const message = (error as Error).message;
      throw new WebhookRejectedException(
        `no pasó la verificación: ${message}`,
        /timestamp/i.test(message) ? 'timestamp' : 'signature',
      );
    }
  }
}
