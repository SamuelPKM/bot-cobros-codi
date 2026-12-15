import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { formatMoney } from '@/shared/format/format';
import { fonts, radius, spacing, themedStyles, usePalette } from '@/shared/ui/theme';
import type { ChargeMethod } from '../types/charge.types';

const VIA: Record<ChargeMethod, string> = { push: 'por push', qr: 'por QR', link: 'con liga' };

interface Props {
  method: ChargeMethod;
  preview: { subtotal: number; tip: number; total: number } | null;
  busy: boolean;
  /** Safe area inferior del dispositivo. */
  bottomInset: number;
  onPress: () => void;
}

/** Barra fija con el total en vivo y el botón principal. */
export function NewChargeBar({ method, preview, busy, bottomInset, onPress }: Props) {
  const palette = usePalette();
  const styles = useStyles();
  const label = preview ? `Cobrar ${formatMoney(preview.total)} ${VIA[method]}` : 'Cobrar';
  return (
    <View style={[styles.bar, { paddingBottom: spacing.md + bottomInset }]}>
      {preview ? (
        <View accessibilityLiveRegion="polite" style={styles.total}>
          <Text style={styles.totalText}>{`Total a cobrar: ${formatMoney(preview.total)}`}</Text>
          {preview.tip > 0 ? (
            <Text style={styles.detail}>{`Cobro ${formatMoney(preview.subtotal)} + propina ${formatMoney(preview.tip)}`}</Text>
          ) : null}
        </View>
      ) : null}
      {/* Sin monto válido se ve apagado pero se puede tocar: así dice qué falta. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: pressed ? palette.primaryPressed : palette.primary },
          (!preview || busy) && { opacity: 0.6 },
        ]}>
        {busy ? <ActivityIndicator color={palette.onPrimary} /> : <Text style={styles.label}>{label}</Text>}
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles((palette) => ({
  bar: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  total: { gap: 2 },
  totalText: { fontFamily: fonts.semibold, fontSize: 16, color: palette.text, fontVariant: ['tabular-nums'] },
  detail: { fontFamily: fonts.regular, fontSize: 14, color: palette.muted, fontVariant: ['tabular-nums'] },
  button: { minHeight: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  label: { fontFamily: fonts.semibold, fontSize: 16, color: palette.onPrimary, fontVariant: ['tabular-nums'] },
}));
