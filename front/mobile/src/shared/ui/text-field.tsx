import { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fonts, radius, themedStyles, usePalette } from './theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  hint?: string;
}

/**
 * Campo de texto con etiqueta, ayuda y error. Si es de contraseña (`secureTextEntry`), trae
 * un botón con un ojo para ver u ocultar lo que se escribió, como en la web.
 */
export function TextField({ label, error, hint, onFocus, onBlur, secureTextEntry, ...input }: TextFieldProps) {
  const palette = usePalette();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const isPassword = Boolean(secureTextEntry);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={palette.subtle}
          secureTextEntry={isPassword && !visible}
          style={[
            styles.input,
            isPassword && styles.inputWithToggle,
            { borderColor: error ? palette.dangerInput : focused ? palette.primary : palette.borderInput },
          ]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...input}
        />
        {isPassword && (
          <Pressable
            onPress={() => setVisible((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            accessibilityState={{ selected: visible, disabled: input.editable === false }}
            disabled={input.editable === false}
            hitSlop={4}
            style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}>
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={[styles.help, { color: palette.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.help, { color: palette.muted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

// Los mismos íconos de línea que la web (front/web/src/shared/ui/icons.tsx).
function EyeIcon() {
  const palette = usePalette();
  return (
    <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={palette.muted} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M1.75 10S4.75 4.25 10 4.25 18.25 10 18.25 10 15.25 15.75 10 15.75 1.75 10 1.75 10Z" />
      <Circle cx={10} cy={10} r={2.5} />
    </Svg>
  );
}

function EyeOffIcon() {
  const palette = usePalette();
  return (
    <Svg width={22} height={22} viewBox="0 0 20 20" fill="none" stroke={palette.muted} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M8.2 4.45A8 8 0 0 1 10 4.25C15.25 4.25 18.25 10 18.25 10a14 14 0 0 1-2.1 2.85M5.3 5.8C3 7.3 1.75 10 1.75 10S4.75 15.75 10 15.75c1.6 0 3-.5 4.2-1.3" />
      <Path d="M8.25 8.25a2.5 2.5 0 0 0 3.5 3.5M2.5 2.5l15 15" />
    </Svg>
  );
}

const useStyles = themedStyles((palette) => ({
  field: { gap: 6 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: palette.textStrong },
  input: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 16,
    minHeight: 48,
    color: palette.text,
    backgroundColor: palette.surface,
  },
  inputWithToggle: { paddingRight: 52 },
  toggle: {
    position: 'absolute',
    right: 4,
    top: 4,
    bottom: 4,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  togglePressed: { backgroundColor: palette.neutralSurface },
  help: { fontFamily: fonts.regular, fontSize: 14 },
}));
