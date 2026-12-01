import { describe, expect, it } from 'vitest';
import {
  formatDay,
  globalRowLabel,
  globalStatusLabel,
  parseGlobalsRange,
  yesterdayInMexicoCity,
} from './global-invoice.policy';

const params = (query: string) => new URLSearchParams(query);
// 2026-12-05 10:00 en CDMX (UTC-6)
const NOW = new Date('2026-12-05T16:00:00Z');

describe('yesterdayInMexicoCity', () => {
  it('es el día anterior en la Ciudad de México', () => {
    expect(yesterdayInMexicoCity(NOW)).toBe('2026-12-04');
  });
  it('de madrugada en CDMX todavía cuenta el día local, no el UTC', () => {
    // 2026-12-06 03:00 UTC = 2026-12-05 21:00 CDMX
    expect(yesterdayInMexicoCity(new Date('2026-12-06T03:00:00Z'))).toBe('2026-12-04');
  });
  it('cruza de mes', () => {
    expect(yesterdayInMexicoCity(new Date('2026-12-01T12:00:00Z'))).toBe('2026-11-30');
  });
});

describe('parseGlobalsRange', () => {
  it('sin fechas: los últimos 30 días hasta hoy', () => {
    expect(parseGlobalsRange(params(''), NOW)).toEqual({
      ok: true,
      from: '2026-11-06',
      to: '2026-12-05',
      query: '?from=2026-11-06&to=2026-12-05',
    });
  });
  it('con rango válido', () => {
    expect(parseGlobalsRange(params('from=2026-11-01&to=2026-11-30'), NOW)).toMatchObject({
      ok: true,
      query: '?from=2026-11-01&to=2026-11-30',
    });
  });
  it('pide las dos fechas o ninguna', () => {
    expect(parseGlobalsRange(params('from=2026-11-01'), NOW)).toEqual({
      ok: false,
      error: 'Elige las dos fechas o ninguna.',
    });
  });
  it('rechaza fechas mal escritas o al revés', () => {
    expect(parseGlobalsRange(params('from=2026-13-01&to=2026-11-30'), NOW).ok).toBe(false);
    expect(parseGlobalsRange(params('from=2026-11-30&to=2026-11-01'), NOW)).toEqual({
      ok: false,
      error: 'La fecha inicial debe ser anterior a la final.',
    });
  });
  it('máximo 93 días', () => {
    expect(parseGlobalsRange(params('from=2026-09-04&to=2026-12-05'), NOW).ok).toBe(true); // 93 días
    expect(parseGlobalsRange(params('from=2026-09-03&to=2026-12-05'), NOW)).toEqual({
      ok: false,
      error: 'El rango puede ser de máximo 93 días.',
    });
  });
});

describe('etiquetas', () => {
  it('estado', () => {
    expect(globalStatusLabel('valid')).toBe('Timbrada');
    expect(globalStatusLabel('pending')).toBe('En proceso');
    expect(globalStatusLabel('issuing')).toBe('En proceso');
    expect(globalStatusLabel('failed')).toBe('Falló');
    expect(globalStatusLabel('cancelled')).toBe('Cancelada');
  });
  it('fecha dd/mm/aaaa', () => {
    expect(formatDay('2026-12-04')).toBe('04/12/2026');
  });
  it('fila: la parte solo aparece desde la 2', () => {
    expect(globalRowLabel({ date: '2026-12-04', part: 1 })).toBe('04/12/2026');
    expect(globalRowLabel({ date: '2026-12-04', part: 2 })).toBe('04/12/2026 (parte 2)');
  });
});
