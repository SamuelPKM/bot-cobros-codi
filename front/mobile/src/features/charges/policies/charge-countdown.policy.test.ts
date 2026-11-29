import { EXPIRED_LABEL, remainingLabel } from './charge-countdown.policy';

const NOW = Date.parse('2026-12-01T18:00:00Z');

describe('remainingLabel', () => {
  it('sin vencimiento no hay cuenta regresiva', () => {
    expect(remainingLabel(null, NOW)).toBeNull();
  });

  it('da mm:ss', () => {
    expect(remainingLabel('2026-12-01T18:04:32Z', NOW)).toBe('Vence en 4:32');
    expect(remainingLabel('2026-12-01T18:00:05Z', NOW)).toBe('Vence en 0:05');
    expect(remainingLabel('2026-12-01T18:10:00Z', NOW)).toBe('Vence en 10:00');
  });

  it('en 0 o después ya venció', () => {
    expect(remainingLabel('2026-12-01T18:00:00Z', NOW)).toBe(EXPIRED_LABEL);
    expect(remainingLabel('2026-12-01T17:00:00Z', NOW)).toBe('Venció, pide un QR o liga nueva');
  });

  it('una fecha inválida no muestra nada', () => {
    expect(remainingLabel('nada', NOW)).toBeNull();
  });
});
