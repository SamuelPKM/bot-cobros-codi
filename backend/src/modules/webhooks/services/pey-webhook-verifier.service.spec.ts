import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Webhook } from 'standardwebhooks';
import {
  PeyWebhookVerifier,
  WebhookRejectedException,
} from './pey-webhook-verifier.service';

const SECRET = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw';

function signed(
  payload: object,
  { id = 'msg_1', at = new Date(), secret = SECRET } = {},
) {
  const body = JSON.stringify(payload);
  return {
    body: Buffer.from(body),
    headers: {
      'webhook-id': id,
      'webhook-timestamp': String(Math.floor(at.getTime() / 1000)),
      'webhook-signature': new Webhook(secret).sign(id, at, body),
    },
  };
}

/** Cada negocio tiene su propio secreto: se verifica con el del negocio de la URL. */
describe('PeyWebhookVerifier', () => {
  const base = new PeyWebhookVerifier();
  const verifier = {
    verify: (body: Buffer | undefined, headers: Record<string, string>) =>
      base.verify(SECRET, body, headers),
  };
  const event = { type: 'codi.pn.payment_received', transactionId: 'TX1' };

  it('devuelve el evento y su webhook-id cuando la firma es válida', () => {
    const { body, headers } = signed(event, { id: 'msg_42' });
    expect(verifier.verify(body, headers)).toEqual({ id: 'msg_42', event });
  });

  it('verifica sobre los bytes crudos: un cuerpo re-serializado distinto no pasa', () => {
    const { headers } = signed(event);
    const reformatted = Buffer.from(JSON.stringify(event, null, 2));
    expect(() => verifier.verify(reformatted, headers)).toThrow(
      UnauthorizedException,
    );
  });

  it('rechaza otro secreto, un timestamp viejo o la falta de headers', () => {
    const other = signed(event, {
      secret: 'whsec_b3Ryb3NlY3JldG9kaXN0aW50bw==',
    });
    expect(() => verifier.verify(other.body, other.headers)).toThrow(
      UnauthorizedException,
    );

    const old = signed(event, { at: new Date(Date.now() - 10 * 60 * 1000) });
    expect(() => verifier.verify(old.body, old.headers)).toThrow(
      UnauthorizedException,
    );

    expect(() => verifier.verify(Buffer.from('{}'), {})).toThrow(
      UnauthorizedException,
    );
    expect(() => verifier.verify(undefined, signed(event).headers)).toThrow(
      UnauthorizedException,
    );
  });

  it('responde 503 mientras no esté configurado el secreto (pey reintentará)', () => {
    const { body, headers } = signed(event);
    expect(() => new PeyWebhookVerifier().verify(null, body, headers)).toThrow(
      ServiceUnavailableException,
    );
  });
});

/** Para los registros: a pey siempre le responde "Firma inválida", pero el motivo real queda anotado. */
describe('PeyWebhookVerifier: motivo del rechazo', () => {
  const verifier = new PeyWebhookVerifier();
  const event = { type: 'codi.qr.payment_received', transactionId: 'TX9' };

  function rejection(run: () => unknown): WebhookRejectedException {
    try {
      run();
    } catch (error) {
      expect(error).toBeInstanceOf(WebhookRejectedException);
      expect((error as WebhookRejectedException).message).toBe(
        'Firma inválida',
      );
      return error as WebhookRejectedException;
    }
    throw new Error('debió rechazarse');
  }

  it('firmado con otro secreto (p. ej. de otra API key o ya rotado)', () => {
    const { body, headers } = signed(event, {
      secret: 'whsec_b3Ryb3NlY3JldG9kaXN0aW50bw==',
    });
    expect(
      rejection(() => verifier.verify(SECRET, body, headers)).reason,
    ).toMatch(/no pasó la verificación: .*signature/i);
  });

  it('firmado hace más de 5 minutos (reloj desfasado o reintento viejo)', () => {
    const { body, headers } = signed(event, {
      at: new Date(Date.now() - 10 * 60_000),
    });
    expect(
      rejection(() => verifier.verify(SECRET, body, headers)).reason,
    ).toMatch(/no pasó la verificación: .*timestamp/i);
  });

  it('sin el header webhook-id', () => {
    const { body, headers } = signed(event);
    const rest: Record<string, string> = { ...headers };
    delete rest['webhook-id'];
    expect(rejection(() => verifier.verify(SECRET, body, rest)).reason).toBe(
      'llegó sin el header webhook-id',
    );
  });
});
