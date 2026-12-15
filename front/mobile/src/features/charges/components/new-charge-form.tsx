import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { acceptsTips, CONCEPT_EXAMPLES, type BusinessType } from '@/features/businesses/constants/business-type.constants';
import { messageFor } from '@/shared/api/error-message';
import { Notice } from '@/shared/ui/notice';
import { TextField } from '@/shared/ui/text-field';
import { fonts, radius, spacing, themedStyles, usePalette } from '@/shared/ui/theme';
import { formatMoney } from '@/shared/format/format';
import {
  formatPhone,
  parseNewChargeForm,
  tipPreview,
  type NewChargeField,
  type NewChargeInput,
  type NewChargeValues,
  type TipOption,
} from '../policies/new-charge-form.policy';
import type { ChargeMethod } from '../types/charge.types';
import { ConfirmChargeSheet } from './confirm-charge-sheet';
import { NewChargeBar } from './new-charge-bar';
import { NewChargeMethodCard } from './new-charge-method-card';

const METHODS: ChargeMethod[] = ['push', 'qr', 'link'];

const TIP_OPTIONS: { value: TipOption; label: string; percent?: number }[] = [
  { value: 'none', label: 'Sin propina' },
  { value: '10', label: '10%', percent: 10 },
  { value: '15', label: '15%', percent: 15 },
  { value: '20', label: '20%', percent: 20 },
  { value: 'custom', label: 'Otra' },
];

interface Props {
  onSubmit: (input: NewChargeInput) => Promise<void>;
  /** Safe area inferior, para que la barra fija no quede bajo la barra del sistema. */
  bottomInset?: number;
  /** Giro del negocio: la propina solo aparece en restaurantes. null mientras carga (sin propina). */
  businessType?: BusinessType | null;
}

export function NewChargeForm({ onSubmit, bottomInset = 0, businessType = 'restaurante' }: Props) {
  const palette = usePalette();
  const styles = useStyles();
  const tips = businessType !== null && acceptsTips(businessType);
  const [values, setValues] = useState<NewChargeValues>({
    method: 'push',
    phone: '',
    amount: '',
    concept: '',
    tipOption: 'none',
    tip: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<NewChargeField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<NewChargeInput | null>(null);
  // El estado tarda un render; el ref corta el segundo toque al instante.
  const sending = useRef(false);

  // Si el giro no lleva propina, se ignora la que hubiera quedado elegida.
  const effective: NewChargeValues = tips ? values : { ...values, tipOption: 'none', tip: '' };
  const preview = tipPreview(effective);

  const set = (key: keyof NewChargeValues) => (value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function send(data: NewChargeInput) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      await onSubmit(data);
    } catch (error) {
      setFormError(messageFor(error));
    } finally {
      sending.current = false;
      setBusy(false);
      setPending(null);
    }
  }

  function submit() {
    if (sending.current) return;
    const parsed = parseNewChargeForm(effective);
    setFormError(null);
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
      return;
    }
    setFieldErrors({});
    // Push le llega al cliente al instante: se confirma antes. QR y liga no mandan nada hasta que se usan.
    if (parsed.data.method === 'push') setPending(parsed.data);
    else void send(parsed.data);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <View style={styles.amountBlock}>
          <View style={styles.amountRow}>
            <Text accessible={false} style={styles.currency}>
              $
            </Text>
            <TextInput
              accessibilityLabel="Monto"
              accessibilityHint={fieldErrors.amount}
              autoFocus
              value={values.amount}
              onChangeText={set('amount')}
              placeholder="0.00"
              placeholderTextColor={palette.borderInput}
              keyboardType="decimal-pad"
              style={styles.amountInput}
            />
          </View>
          {fieldErrors.amount ? <Text style={styles.amountError}>{fieldErrors.amount}</Text> : null}
        </View>

        {formError ? <Notice message={formError} /> : null}

        <View accessibilityRole="radiogroup" accessibilityLabel="Cómo cobrar" style={styles.methods}>
          {METHODS.map((method) => (
            <NewChargeMethodCard
              key={method}
              method={method}
              selected={values.method === method}
              onSelect={() => set('method')(method)}
            />
          ))}
        </View>

        {values.method === 'push' ? (
          <TextField
            label="Celular del cliente"
            value={values.phone}
            onChangeText={(text) => set('phone')(formatPhone(text))}
            error={fieldErrors.phone}
            hint="10 dígitos, con CoDi activo en su banco"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
          />
        ) : null}

        {tips ? (
          <>
            <View style={styles.tipBlock}>
              <Text style={styles.sectionLabel}>Propina</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Propina" style={styles.chips}>
                {TIP_OPTIONS.map(({ value, label, percent }) => {
                  const selected = values.tipOption === value;
                  const text =
                    percent !== undefined && preview
                      ? `${label} · ${formatMoney(tipPreview({ ...values, tipOption: value })?.tip ?? 0)}`
                      : label;
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="radio"
                      accessibilityLabel={text}
                      accessibilityState={{ checked: selected }}
                      onPress={() => setValues((current) => ({ ...current, tipOption: value }))}
                      style={[styles.chip, selected && styles.chipActive]}>
                      <Text style={[styles.chipText, { color: selected ? palette.brandText : palette.muted }]}>
                        {text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {values.tipOption === 'custom' ? (
              <TextField
                label="Propina (pesos)"
                value={values.tip}
                onChangeText={set('tip')}
                error={fieldErrors.tip}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            ) : fieldErrors.tip ? (
              <Notice message={fieldErrors.tip} />
            ) : null}
          </>
        ) : null}

        <TextField
          label="Concepto (opcional)"
          value={values.concept}
          onChangeText={set('concept')}
          error={fieldErrors.concept}
          maxLength={40}
          placeholder={businessType ? CONCEPT_EXAMPLES[businessType] : undefined}
          returnKeyType="done"
        />
      </ScrollView>

      <NewChargeBar method={values.method} preview={preview} busy={busy && pending === null} bottomInset={bottomInset} onPress={submit} />

      <ConfirmChargeSheet
        charge={pending}
        busy={busy}
        bottomInset={bottomInset}
        onConfirm={() => pending && void send(pending)}
        onCancel={() => setPending(null)}
      />
    </KeyboardAvoidingView>
  );
}

const useStyles = themedStyles((palette) => ({
  root: { flex: 1, backgroundColor: palette.background },
  scroll: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg },
  amountBlock: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  currency: { fontFamily: fonts.semibold, fontSize: 44, color: palette.subtle },
  amountInput: {
    minWidth: 120,
    fontFamily: fonts.semibold,
    fontSize: 44,
    color: palette.text,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    padding: 0,
  },
  amountError: { fontFamily: fonts.regular, fontSize: 14, color: palette.danger, textAlign: 'center' },
  methods: { gap: spacing.sm },
  tipBlock: { gap: 6 },
  sectionLabel: { fontFamily: fonts.medium, fontSize: 14, color: palette.textStrong },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { borderColor: palette.primary, backgroundColor: palette.brandSoft },
  chipText: { fontFamily: fonts.medium, fontSize: 14, fontVariant: ['tabular-nums'] },
}));
