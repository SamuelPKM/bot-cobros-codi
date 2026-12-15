import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { messageFor } from '@/shared/api/error-message';
import { formatDateTime, formatMoney, formatPhone, formatTime } from '@/shared/format/format';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';
import { fonts, radius, spacing, usePalette } from '@/shared/ui/theme';
import { usePaidCelebration } from '../hooks/use-paid-celebration';
import type { InvoiceChannel, InvoiceDelivery, PublicCharge } from '../interfaces/public-charge.interface';
import { activeLink, activeQr, isWaitingPayment, kindLabel } from '../policies/charge-view.policy';
import { ChargeHero } from './charge-hero';
import { ChargeInvoiceCode } from './charge-invoice-code';
import { ChargeQrFullscreen } from './charge-qr-fullscreen';
import { QrCode } from './qr-code';

interface ChargeDetailProps {
  charge: PublicCharge;
  /** Plan B del mismo cobro; la pantalla pone el cobro que devuelva la API. */
  onFallback: (kind: 'qr' | 'link') => Promise<void>;
  /** Manda el código de factura al cliente; la pantalla recarga el cobro. */
  onSendInvoiceCode?: (channel: InvoiceChannel, to: string) => Promise<InvoiceDelivery>;
}

export function ChargeDetail({ charge, onFallback, onSendInvoiceCode }: ChargeDetailProps) {
  const palette = usePalette();
  const [busy, setBusy] = useState<'qr' | 'link' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const waiting = isWaitingPayment(charge);
  const qr = activeQr(charge);
  const link = activeLink(charge);
  const celebrate = usePaidCelebration(charge.status, formatMoney(charge.amount));
  const problems = charge.attempts.filter((a) => a.error);

  async function fallback(kind: 'qr' | 'link') {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await onFallback(kind);
    } catch (failure) {
      setError(messageFor(failure));
    } finally {
      setBusy(null);
    }
  }

  const shareLink = (url: string) =>
    Share.share({
      message: `Paga ${formatMoney(charge.amount)}${charge.concept ? ` (${charge.concept})` : ''} aquí: ${url}`,
    }).catch(() => undefined);

  return (
    <View style={styles.wrap}>
      <ChargeHero charge={charge} celebrate={celebrate} />

      {charge.status === 'paid' && charge.invoicing ? (
        <ChargeInvoiceCode
          code={charge.invoicing.code}
          status={charge.invoicing.status}
          payerPhone={charge.payerPhone}
          deliveries={charge.invoicing.deliveries}
          creditNote={charge.invoicing.creditNote}
          onSend={onSendInvoiceCode}
        />
      ) : null}

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {charge.tip > 0 ? (
          <Text style={[styles.line, { color: palette.muted }]}>
            {`Cobro ${formatMoney(charge.subtotal)} · Propina ${formatMoney(charge.tip)}`}
          </Text>
        ) : null}
        {charge.concept ? <Text style={[styles.line, { color: palette.text }]}>{charge.concept}</Text> : null}
        <Text style={[styles.line, { color: palette.muted }]}>
          {[charge.payerPhone ? formatPhone(charge.payerPhone) : null, charge.seller.name, formatDateTime(charge.createdAt)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>

      {waiting && problems.length
        ? problems.map((attempt) => (
            <Notice key={attempt.id} message={`${kindLabel(attempt.kind)}: ${attempt.error}`} tone="info" />
          ))
        : null}

      {qr ? (
        <View style={[styles.card, styles.center, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <QrCode value={qr.qrString} />
          {qr.expiresAt ? (
            <Text style={[styles.line, { color: palette.muted }]}>{`Vence a las ${formatTime(qr.expiresAt)}`}</Text>
          ) : null}
          <ChargeQrFullscreen value={qr.qrString} amount={charge.amount} />
        </View>
      ) : null}

      {link ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text selectable style={[styles.link, { color: palette.text }]}>
            {link}
          </Text>
          <Button label="Compartir liga" variant="secondary" onPress={() => void shareLink(link)} />
        </View>
      ) : null}

      {error ? <Notice message={error} /> : null}

      {waiting && (!qr || !link) ? (
        <View style={styles.fallbacks}>
          <Text style={[styles.line, { color: palette.muted }]}>¿No le llegó? Es el mismo cobro, no se cobra dos veces:</Text>
          {!qr ? (
            <Button label="Mostrar QR" variant="secondary" busy={busy === 'qr'} disabled={busy !== null} onPress={() => void fallback('qr')} />
          ) : null}
          {!link ? (
            <Button label="Liga de pago" variant="secondary" busy={busy === 'link'} disabled={busy !== null} onPress={() => void fallback('link')} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  center: { alignItems: 'center' },
  line: { fontFamily: fonts.regular, fontSize: 14 },
  link: { fontFamily: fonts.regular, fontSize: 14 },
  fallbacks: { gap: spacing.sm },
});
