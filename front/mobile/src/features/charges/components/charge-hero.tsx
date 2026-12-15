import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { formatMoney } from '@/shared/format/format';
import { fonts, radius, spacing, themedStyles, usePalette } from '@/shared/ui/theme';
import { useReduceMotion } from '../hooks/use-reduce-motion';
import type { PublicCharge } from '../interfaces/public-charge.interface';
import { useCountdown } from '../hooks/use-countdown';
import { currentAttempt, heroFor } from '../policies/charge-hero.policy';

interface ChargeHeroProps {
  charge: PublicCharge;
  /** true cuando el pago llegó con la pantalla abierta: el check entra animado. */
  celebrate: boolean;
}

function PulsingDot({ reduceMotion }: { reduceMotion: boolean }) {
  const styles = useStyles();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.1] });

  return (
    <View style={styles.dotBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[styles.halo, { opacity, transform: [{ scale }] }]} />
      <View style={styles.dot} />
    </View>
  );
}

function PaidCheck({ animate }: { animate: boolean }) {
  const styles = useStyles();
  const palette = usePalette();
  const [grow] = useState(() => new Animated.Value(animate ? 0 : 1));

  useEffect(() => {
    if (!animate) return;
    Animated.spring(grow, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
  }, [animate, grow]);

  return (
    <Animated.View testID="hero-check" style={[styles.check, { transform: [{ scale: grow }], opacity: grow }]}>
      <Svg width={44} height={44} viewBox="0 0 24 24">
        <Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={palette.surface} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

export function ChargeHero({ charge, celebrate }: ChargeHeroProps) {
  const palette = usePalette();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const hero = heroFor(charge);
  const countdown = useCountdown(currentAttempt(charge)?.expiresAt ?? null);
  const colors = {
    waiting: { bg: palette.brandSoft, border: palette.successBorder, fg: palette.brandText },
    paid: { bg: palette.successSurface, border: palette.successBorder, fg: palette.success },
    inactive: { bg: palette.neutralSurface, border: palette.border, fg: palette.muted },
  }[hero.tone];

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.card, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      {hero.tone === 'waiting' ? <PulsingDot reduceMotion={reduceMotion} /> : null}
      {hero.tone === 'paid' ? <PaidCheck animate={celebrate && !reduceMotion} /> : null}
      <Text style={[styles.title, { color: colors.fg }]}>{hero.title}</Text>
      <Text style={[styles.amount, { color: hero.tone === 'inactive' ? palette.subtle : palette.text }]}>
        {formatMoney(charge.amount)}
      </Text>
      {hero.hint ? <Text style={[styles.hint, { color: colors.fg }]}>{hero.hint}</Text> : null}
      {countdown ? (
        <Text accessibilityRole="timer" style={[styles.hint, { color: colors.fg }]}>
          {countdown}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = themedStyles((palette) => ({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  dotBox: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: palette.brandBright },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: palette.primary },
  check: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.semibold, fontSize: 20 },
  amount: { fontFamily: fonts.bold, fontSize: 40, fontVariant: ['tabular-nums'] },
  hint: { fontFamily: fonts.regular, fontSize: 14, textAlign: 'center' },
}));
