import { aCharge } from '../../../../test/fixtures';
import type { PublicAttempt } from '../interfaces/public-charge.interface';
import { currentAttempt, heroFor } from './charge-hero.policy';

const attempt = (over: Partial<PublicAttempt>): PublicAttempt => ({
  id: 2,
  kind: 'push',
  status: 'pending',
  expiresAt: null,
  error: null,
  qrString: null,
  linkUrl: null,
  ...over,
});

describe('heroFor', () => {
  it('pendiente por push', () => {
    expect(heroFor(aCharge())).toEqual({
      tone: 'waiting',
      title: 'Esperando el pago',
      hint: 'Le llegó la solicitud a la app de su banco',
    });
  });

  it('pendiente: usa el método del último intento vigente', () => {
    const qr = aCharge({ attempts: [attempt({ id: 1 }), attempt({ id: 2, kind: 'qr', qrString: 'x' })] });
    expect(heroFor(qr).hint).toBe('Pídele que escanee el código');
    const link = aCharge({ attempts: [attempt({ id: 1, kind: 'qr' }), attempt({ id: 3, kind: 'link', linkUrl: 'u' })] });
    expect(heroFor(link).hint).toBe('Comparte la liga con tu cliente');
  });

  it('ignora intentos fallidos', () => {
    const c = aCharge({ attempts: [attempt({ id: 1, kind: 'qr' }), attempt({ id: 2, kind: 'push', status: 'failed' })] });
    expect(currentAttempt(c)?.kind).toBe('qr');
  });

  it('pagado muestra método y hora', () => {
    const hero = heroFor(aCharge({ status: 'paid', paidVia: 'qr', paidAt: '2026-12-01T18:07:00Z' }));
    expect(hero).toEqual({ tone: 'paid', title: 'Pagado', hint: 'QR · 12:07' });
  });

  it('vencido y cancelado', () => {
    expect(heroFor(aCharge({ status: 'expired' }))).toMatchObject({ tone: 'inactive', title: 'Venció sin pagarse' });
    expect(heroFor(aCharge({ status: 'cancelled' }))).toMatchObject({ tone: 'inactive', title: 'Cancelado' });
  });
});
