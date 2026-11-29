import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { ChargeStatus } from '../types/charge.types';

/**
 * true solo si el cobro pasó de pendiente a pagado con la pantalla abierta:
 * ahí vibra una vez y lo anuncia. Si ya llegó pagado, no celebra.
 */
export function usePaidCelebration(status: ChargeStatus, total: string): boolean {
  const previous = useRef(status);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    const was = previous.current;
    previous.current = status;
    if (was === 'pending' && status === 'paid') {
      setCelebrate(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      AccessibilityInfo.announceForAccessibility(`Pago recibido, ${total}`);
    }
  }, [status, total]);

  return celebrate;
}
