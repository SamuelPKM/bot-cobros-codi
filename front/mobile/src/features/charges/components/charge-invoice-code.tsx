import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/shared/ui/button';
import { fonts, palette, radius, spacing } from '@/shared/ui/theme';

interface ChargeInvoiceCodeProps {
  code: string;
  /** Nombre del negocio, si la pantalla lo tiene. */
  businessName?: string | null;
}

export function ChargeInvoiceCode({ code, businessName }: ChargeInvoiceCodeProps) {
  const spelled = code.split('').join(' ');
  const message = `Para pedir tu factura${businessName ? ` de ${businessName}` : ''} usa este código: ${code}`;

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
        ¿Tu cliente quiere factura?
      </Text>
      <Text style={[styles.line, { color: palette.muted }]}>Dale este código para que la pida:</Text>
      <Text selectable accessibilityLabel={spelled} style={[styles.code, { color: palette.text }]}>
        {code}
      </Text>
      <Button
        label="Compartir código"
        variant="secondary"
        onPress={() => void Share.share({ message }).catch(() => undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  title: { fontFamily: fonts.semibold, fontSize: 16 },
  line: { fontFamily: fonts.regular, fontSize: 14 },
  // iOS no tiene la familia 'monospace': Menlo es su monoespaciada del sistema.
  code: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),fontSize: 32, letterSpacing: 6, textAlign: 'center' },
});
