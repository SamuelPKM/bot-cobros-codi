import { Modal, Pressable, Text, View } from 'react-native';
import { formatMoney } from '@/shared/format/format';
import { Button } from '@/shared/ui/button';
import { fonts, radius, spacing, themedStyles } from '@/shared/ui/theme';
import { formatPhone, type NewChargeInput } from '../policies/new-charge-form.policy';

interface Props {
  /** Datos ya validados; null mantiene la hoja cerrada. */
  charge: NewChargeInput | null;
  busy: boolean;
  bottomInset: number;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Hoja de confirmación antes de mandar un cobro push al celular del cliente. */
export function ConfirmChargeSheet({ charge, busy, bottomInset, onConfirm, onCancel }: Props) {
  const styles = useStyles();
  const tip = charge?.tip ?? 0;
  return (
    <Modal visible={charge !== null} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable accessible={false} style={styles.dim} onPress={busy ? undefined : onCancel} />
        {charge ? (
          <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: spacing.lg + bottomInset }]}>
            <Text accessibilityRole="header" style={styles.title}>
              ¿Mandar el cobro?
            </Text>
            <Text style={styles.total}>{formatMoney(charge.amount + tip)}</Text>
            <View style={styles.details}>
              <Text style={styles.detail}>{`A ${formatPhone(charge.phone ?? '')}`}</Text>
              {charge.concept ? <Text style={styles.detail}>{charge.concept}</Text> : null}
              {tip > 0 ? (
                <Text style={styles.detail}>{`Cobro ${formatMoney(charge.amount)} + propina ${formatMoney(tip)}`}</Text>
              ) : null}
            </View>
            <View style={styles.actions}>
              <Button label="Sí, mandar cobro" onPress={onConfirm} busy={busy} />
              <Button label="Corregir" variant="secondary" onPress={onCancel} disabled={busy} />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const useStyles = themedStyles((palette) => ({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(24,24,27,0.5)' },
  sheet: {
    gap: spacing.md,
    padding: spacing.lg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: palette.surface,
  },
  title: { fontFamily: fonts.semibold, fontSize: 20, color: palette.text, textAlign: 'center' },
  total: { fontFamily: fonts.semibold, fontSize: 44, color: palette.text, textAlign: 'center', fontVariant: ['tabular-nums'] },
  details: { gap: 4, alignItems: 'center' },
  detail: { fontFamily: fonts.regular, fontSize: 16, color: palette.muted, textAlign: 'center', fontVariant: ['tabular-nums'] },
  actions: { gap: spacing.sm },
}));
