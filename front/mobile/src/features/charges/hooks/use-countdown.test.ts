import { act, renderHook } from '@testing-library/react-native';
import { useCountdown } from './use-countdown';

describe('useCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T18:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('baja cada segundo', async () => {
    const { result } = await renderHook(() => useCountdown('2026-12-01T18:04:32Z'));
    expect(result.current).toBe('Vence en 4:32');
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current).toBe('Vence en 4:31');
    await act(async () => {
      jest.advanceTimersByTime(31000);
    });
    expect(result.current).toBe('Vence en 4:00');
  });

  it('al llegar a 0 avisa que venció', async () => {
    const { result } = await renderHook(() => useCountdown('2026-12-01T18:00:02Z'));
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(result.current).toBe('Venció, pide un QR o liga nueva');
  });

  it('sin vencimiento no hay texto ni temporizador', async () => {
    const start = jest.spyOn(globalThis, 'setInterval');
    const { result } = await renderHook(() => useCountdown(null));
    expect(result.current).toBeNull();
    expect(start).not.toHaveBeenCalled();
  });

  it('limpia el temporizador al salir', async () => {
    const start = jest.spyOn(globalThis, 'setInterval');
    const stop = jest.spyOn(globalThis, 'clearInterval');
    const { unmount } = await renderHook(() => useCountdown('2026-12-01T18:04:32Z'));
    expect(start).toHaveBeenCalledTimes(1);
    await unmount();
    expect(stop).toHaveBeenCalledWith(start.mock.results[0].value);
  });
});
