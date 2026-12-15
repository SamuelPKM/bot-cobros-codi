import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { formatMoney } from '@/shared/format/format';
import { Button } from '@/shared/ui/button';
import { fonts, lightPalette, spacing } from '@/shared/ui/theme';
import { QrCode } from './qr-code';

/** Botón "Mostrar en grande" y el QR a pantalla completa para que lo escaneen de lejos. */
export function ChargeQrFullscreen({ value, amount }: { value: string; amount: number }) {
  const [open, setOpen] = useState(false);
  const { width } = useWindowDimensions();
  const size = Math.max(200, width - spacing.lg * 2);
  const close = () => setOpen(false);

  return (
    <>
      <Button label="Mostrar en grande" variant="secondary" onPress={() => setOpen(true)} />
      <Modal visible={open} animationType="fade" onRequestClose={close}>
        <Pressable accessible={false} style={styles.screen} onPress={close}>
          <QrCode value={value} size={size} />
          <Text style={styles.amount}>{formatMoney(amount)}</Text>
          <Text style={styles.hint}>Toca para cerrar</Text>
          <View style={styles.close}>
            <Button label="Cerrar" variant="secondary" onPress={close} />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// Blanca con texto oscuro en los dos temas: así el QR se escanea mejor de lejos.
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  amount: { fontFamily: fonts.bold, fontSize: 36, color: lightPalette.text, fontVariant: ['tabular-nums'] },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: lightPalette.muted },
  close: { alignSelf: 'stretch' },
});
