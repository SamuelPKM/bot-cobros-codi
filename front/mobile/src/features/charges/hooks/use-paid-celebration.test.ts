import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';
import { usePaidCelebration } from './use-paid-celebration';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
}));

describe('usePaidCelebration', () => {
  let announce: jest.SpyInstance;
  beforeEach(() => {
    jest.clearAllMocks();
    announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('vibra y anuncia solo al pasar de pendiente a pagado', async () => {
    const { result, rerender } = await renderHook(
      ({ status }: { status: 'pending' | 'paid' }) => usePaidCelebration(status, '$150.00'),
      { initialProps: { status: 'pending' } },
    );
    expect(result.current).toBe(false);
    await rerender({ status: 'paid' });
    expect(result.current).toBe(true);
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(announce).toHaveBeenCalledWith('Pago recibido, $150.00');
    await rerender({ status: 'paid' });
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  });

  it('si ya llegó pagado al abrir, no vibra', async () => {
    const { result } = await renderHook(() => usePaidCelebration('paid', '$150.00'));
    expect(result.current).toBe(false);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
  });
});
