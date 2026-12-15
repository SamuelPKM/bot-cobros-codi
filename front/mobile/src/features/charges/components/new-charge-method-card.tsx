import { Pressable, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { fonts, radius, spacing, themedStyles, usePalette } from '@/shared/ui/theme';
import { kindLabel } from '../policies/charge-view.policy';
import type { ChargeMethod } from '../types/charge.types';

const DESCRIPTIONS: Record<ChargeMethod, string> = {
  push: 'Le llega la solicitud a la app de su banco',
  qr: 'Lo escanea con la app de su banco',
  link: 'Compártela por WhatsApp o mensaje',
};

function MethodIcon({ method, color }: { method: ChargeMethod; color: string }) {
  const stroke = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
      {method === 'push' ? (
        <>
          <Rect x={7} y={2.5} width={10} height={19} rx={2} {...stroke} />
          <Path d="M11 18.5h2" {...stroke} />
        </>
      ) : method === 'qr' ? (
        <>
          <Rect x={3.5} y={3.5} width={7} height={7} rx={1} {...stroke} />
          <Rect x={13.5} y={3.5} width={7} height={7} rx={1} {...stroke} />
          <Rect x={3.5} y={13.5} width={7} height={7} rx={1} {...stroke} />
          <Path d="M14 14h2.5v2.5M20.5 14v.01M14 20.5h.01M17 20.5h3.5V18" {...stroke} />
        </>
      ) : (
        <>
          <Path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" {...stroke} />
          <Path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" {...stroke} />
        </>
      )}
    </Svg>
  );
}

interface Props {
  method: ChargeMethod;
  selected: boolean;
  onSelect: () => void;
}

export function NewChargeMethodCard({ method, selected, onSelect }: Props) {
  const palette = usePalette();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={kindLabel(method)}
      accessibilityHint={DESCRIPTIONS[method]}
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      style={[styles.card, selected && styles.cardActive]}>
      <View style={[styles.icon, selected && styles.iconActive]}>
        <MethodIcon method={method} color={selected ? palette.primary : palette.muted} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{kindLabel(method)}</Text>
        <Text style={styles.description}>{DESCRIPTIONS[method]}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = themedStyles((palette) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.borderInput,
    backgroundColor: palette.surface,
  },
  cardActive: { borderColor: palette.primary, borderWidth: 2, backgroundColor: palette.brandSoft },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.neutralSurface,
  },
  iconActive: { backgroundColor: palette.brandSofter },
  texts: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: palette.text },
  description: { fontFamily: fonts.regular, fontSize: 14, color: palette.muted },
}));
