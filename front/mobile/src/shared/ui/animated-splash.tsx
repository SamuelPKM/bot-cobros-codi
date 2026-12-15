import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useId, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { fonts, themedStyles } from './theme';

/** Lado del ícono: el mismo `imageWidth` del splash nativo en app.json, para que el cambio no se note. */
const MARK = 96;
/** Ease-out fuerte: arranca rápido y se asienta suave. */
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Ease-in-out fuerte: para lo que se mueve dentro de la pantalla. */
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
/** Para la salida: acelera hacia la cámara, como si se entrara a la app por el logo. */
const EASE_IN_EXPO = Easing.bezier(0.7, 0, 0.84, 0);

/**
 * Entrada de la app, una vez por arranque. Empieza idéntica al splash nativo (el ícono
 * centrado sobre el fondo de la web) y lo reemplaza sin salto. Luego:
 * 1. zoom out: el ícono se encoge y gira un poco, tomando impulso;
 * 2. zoom in: vuelve con un rebote de resorte y el punto lima late con una onda (el pago que llega);
 * 3. el ícono sube y «Cóbrale» entra desde abajo;
 * 4. salida: todo hace zoom in hacia la pantalla mientras se desvanece y aparece la app.
 * Dura cerca de un segundo y medio; con «reducir movimiento» solo se desvanece. Es decorativa:
 * el lector de pantalla no la lee y no bloquea toques.
 */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const styles = useStyles();
  const gradientId = `splash-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [zoom] = useState(() => new Animated.Value(1));
  const [tilt] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [wave] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const started = useRef(false);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    // Ya hay un cuadro igual al splash nativo en pantalla: se puede quitar el nativo.
    SplashScreen.hideAsync().catch(() => undefined);

    const native = { useNativeDriver: true } as const;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (reduce) {
          lift.setValue(1);
          Animated.sequence([
            Animated.delay(450),
            Animated.timing(fade, { toValue: 0, duration: 220, easing: EASE_OUT, ...native }),
          ]).start(() => onDone());
          return;
        }
        Animated.sequence([
          Animated.delay(80),
          // 1. Zoom out con un giro: toma impulso.
          Animated.parallel([
            Animated.timing(zoom, { toValue: 0.78, duration: 220, easing: EASE_IN_OUT, ...native }),
            Animated.timing(tilt, { toValue: 1, duration: 220, easing: EASE_IN_OUT, ...native }),
          ]),
          // 2. Zoom in con rebote; 3. sube y entra el nombre.
          Animated.parallel([
            Animated.spring(zoom, { toValue: 1, speed: 11, bounciness: 13, ...native }),
            Animated.spring(tilt, { toValue: 0, speed: 11, bounciness: 9, ...native }),
            Animated.sequence([
              Animated.delay(110),
              Animated.parallel([
                Animated.sequence([
                  Animated.timing(pop, { toValue: 1, duration: 150, easing: EASE_OUT, ...native }),
                  Animated.spring(pop, { toValue: 0, speed: 14, bounciness: 10, ...native }),
                ]),
                Animated.timing(wave, { toValue: 1, duration: 650, easing: EASE_OUT, ...native }),
              ]),
            ]),
            Animated.sequence([
              Animated.delay(200),
              Animated.timing(lift, { toValue: 1, duration: 520, easing: EASE_OUT, ...native }),
            ]),
          ]),
          Animated.delay(160),
          // 4. Zoom in hacia la pantalla y fundido a la app.
          Animated.parallel([
            Animated.timing(burst, { toValue: 1, duration: 360, easing: EASE_IN_EXPO, ...native }),
            Animated.timing(fade, { toValue: 0, duration: 360, easing: EASE_IN_OUT, ...native }),
          ]),
        ]).start(() => onDone());
      });
  }, [burst, fade, lift, onDone, pop, tilt, wave, zoom]);

  const markY = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -26] });
  const markRotate = tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-14deg'] });
  const wordOpacity = lift.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0, 1] });
  const wordY = lift.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const groupScale = burst.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] });
  const dotScale = pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const waveScale = wave.interpolate({ inputRange: [0, 1], outputRange: [1, 3.4] });
  const waveOpacity = wave.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.55, 0] });

  return (
    <Animated.View
      testID="animated-splash"
      pointerEvents="none"
      onLayout={start}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.overlay, { opacity: fade }]}>
      <Animated.View style={[styles.group, { transform: [{ scale: groupScale }] }]}>
        <Animated.View style={{ transform: [{ translateY: markY }, { scale: zoom }, { rotate: markRotate }] }}>
          <Svg width={MARK} height={MARK} viewBox="0 0 64 64">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#10b981" />
                <Stop offset="1" stopColor="#047857" />
              </LinearGradient>
            </Defs>
            <Rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
            <Path
              d="M42.6 21.4 A15 15 0 1 0 42.6 42.6"
              fill="none"
              stroke="#ffffff"
              strokeWidth={7.5}
              strokeLinecap="round"
            />
          </Svg>
          {/* El punto lima va aparte para que pueda latir sin mover el resto del ícono. */}
          <Animated.View style={[styles.dot, styles.wave, { opacity: waveOpacity, transform: [{ scale: waveScale }] }]} />
          <Animated.View style={[styles.dot, { transform: [{ scale: dotScale }] }]} />
        </Animated.View>
        <Animated.Text style={[styles.word, { opacity: wordOpacity, transform: [{ translateY: wordY }] }]}>
          Cóbrale
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

/** El punto del logo: centro en (43.5, 32) y radio 5, en una caja de 64. */
const DOT = (5 / 64) * MARK * 2;

const useStyles = themedStyles((palette) => ({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.background,
  },
  // El ícono queda en el centro exacto de la pantalla, como en el splash nativo; el nombre cuelga debajo.
  group: { width: MARK, height: MARK },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    left: (43.5 / 64) * MARK - DOT / 2,
    top: (32 / 64) * MARK - DOT / 2,
    backgroundColor: palette.accent,
  },
  wave: { backgroundColor: 'transparent', borderWidth: 2, borderColor: palette.accent },
  word: {
    position: 'absolute',
    top: MARK - 8,
    left: -120,
    right: -120,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 34,
    letterSpacing: -1,
    color: palette.text,
  },
}));
