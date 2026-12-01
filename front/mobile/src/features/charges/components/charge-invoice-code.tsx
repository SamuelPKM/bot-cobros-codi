import { useRef, useState } from 'react';
import { Linking, Platform, Share, StyleSheet, Text, View } from 'react-native';
import { messageFor } from '@/shared/api/error-message';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { TextField } from '@/shared/ui/text-field';
import { fonts, palette, radius, spacing } from '@/shared/ui/theme';
import type {
  InvoiceChannel,
  InvoiceDelivery,
  InvoiceDeliveryRecord,
  InvoicingStatus,
} from '../interfaces/public-charge.interface';
import { deliveryLine, parseInvoiceTarget } from '../policies/invoice-delivery.policy';
import { formatPhone } from '../policies/new-charge-form.policy';

interface ChargeInvoiceCodeProps {
  code: string;
  /** Estado de la facturación; sin él se asume 'available'. */
  status?: InvoicingStatus;
  /** Nombre del negocio, si la pantalla lo tiene. */
  businessName?: string | null;
  /** Celular del cliente en cobros push, para prellenar WhatsApp. */
  payerPhone?: string | null;
  deliveries?: InvoiceDeliveryRecord[];
  /** Nota de crédito que Cóbrale emitió a la factura global, si aplica. */
  creditNote?: { uuid: string } | null;
  /** La pantalla hace el envío (y recarga el cobro); sin esto no hay botones de envío. */
  onSend?: (channel: InvoiceChannel, to: string) => Promise<InvoiceDelivery>;
}

const FIELD: Record<InvoiceChannel, string> = { whatsapp: 'Celular del cliente', email: 'Correo del cliente' };

export function ChargeInvoiceCode({
  code,
  status = 'available',
  businessName,
  payerPhone,
  deliveries = [],
  creditNote = null,
  onSend,
}:ChargeInvoiceCodeProps) {
  const spelled = code.split('').join(' ');
  const message = `Para pedir tu factura${businessName ? ` de ${businessName}` : ''} usa este código: ${code}`;
  const [channel, setChannel] = useState<InvoiceChannel | null>(null);
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [result, setResult] = useState<{ text: string; tone: 'success' | 'error' | 'info' } | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const history = deliveryLine(deliveries);

  function open(next: InvoiceChannel) {
    setChannel(next);
    setValue(next === 'whatsapp' && payerPhone ? formatPhone(payerPhone) : '');
    setFieldError(null);
    setResult(null);
  }

  async function send() {
    if (!channel || !onSend || sending.current) return;
    const target = parseInvoiceTarget(channel, value);
    if (!target.ok) {
      setFieldError(target.error);
      return;
    }
    sending.current = true;
    setBusy(true);
    setFieldError(null);
    setResult(null);
    try {
      const delivery = await onSend(channel, target.to);
      setChannel(null);
      if (delivery.sent) setResult({ text: `Listo, se lo mandamos a ${delivery.to}.`, tone: 'success' });
      else if (delivery.fallbackUrl) {
        try {
          await Linking.openURL(delivery.fallbackUrl);
          setResult({ text: 'Abrimos WhatsApp para que lo mandes tú.', tone: 'info' });
        } catch {
          setResult({ text: 'No pudimos abrir WhatsApp.', tone: 'error' });
        }
      } else setResult({ text: 'No pudimos mandar el código.', tone: 'error' });
    } catch (failure) {
      setResult({ text: messageFor(failure), tone: 'error' });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (status === 'invoiced') {
    return (
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.line, { color: palette.text }]}>✓ Tu cliente ya tiene su factura.</Text>
        {creditNote ? (
          <Text style={[styles.small, { color: palette.muted }]}>
            (se descontó de la factura global con una nota de crédito)
          </Text>
        ) : null}
        {history ? <Text style={[styles.small, { color: palette.muted }]}>{history}</Text> : null}
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {status === 'in_global' ? (
        <Text style={[styles.small, { color: palette.muted }]}>
          Esta venta va en la factura global del día. Si tu cliente pide su factura en los próximos 3 meses, Cóbrale ajusta la global
          sola.
        </Text>
      ) : null}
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
      {onSend ? (
        <>
          <Button label="Mandar por WhatsApp" variant="secondary" disabled={busy} onPress={() => open('whatsapp')} />
          <Button label="Mandar por correo" variant="secondary" disabled={busy} onPress={() => open('email')} />
        </>
      ) : null}
      {channel ? (
        <View style={styles.form}>
          <TextField
            label={FIELD[channel]}
            value={value}
            onChangeText={(text) => setValue(channel === 'whatsapp' ? formatPhone(text) : text)}
            keyboardType={channel === 'whatsapp' ? 'phone-pad' : 'email-address'}
            autoCapitalize="none"
            autoCorrect={false}
            error={fieldError ?? undefined}
          />
          <Button label="Enviar" busy={busy} disabled={busy} onPress={() => void send()} />
          <Button label="Cancelar" variant="secondary" disabled={busy} onPress={() => setChannel(null)} />
        </View>
      ) : null}
      {result ? <Notice message={result.text} tone={result.tone} /> : null}
      {history ? <Text style={[styles.small, { color: palette.muted }]}>{history}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  title: { fontFamily: fonts.semibold, fontSize: 16 },
  line: { fontFamily: fonts.regular, fontSize: 14 },
  small: { fontFamily: fonts.regular, fontSize: 12 },
  form: { gap: spacing.sm },
  // iOS no tiene la familia 'monospace': Menlo es su monoespaciada del sistema.
  code: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 32, letterSpacing: 6, textAlign: 'center' },
});
