import { DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/hanken-grotesk';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SessionProvider, useSession } from '@/features/auth/context/session-provider';
import { forgetPushToken, usePushNotifications } from '@/features/notifications/hooks/use-push-notifications';
import { createAppApi } from '@/shared/api/app-api';
import { AnimatedSplash } from '@/shared/ui/animated-splash';
import { fonts, palette, spacing } from '@/shared/ui/theme';

// El splash nativo se queda hasta que AnimatedSplash pinta su primer cuadro (igual al nativo).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const navigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: palette.primaryPressed,
    background: palette.background,
    card: palette.surface,
    text: palette.text,
    border: palette.border,
  },
};

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    DMMono_500Medium,
  });
  const api = useMemo(() => createAppApi(), []);
  const onSignOut = useMemo(() => (api.ok ? forgetPushToken(api.request) : undefined), [api]);
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);

  // Mientras cargan las letras sigue el splash nativo: sin ellas no se puede dibujar el nombre.
  if (!fontsReady && !fontError) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="dark" />
      <View style={styles.root}>
        {api.ok ? (
          <SessionProvider api={api} onSignOut={onSignOut}>
            <RootNavigator />
          </SessionProvider>
        ) : (
          <Centered>
            <Text style={styles.error}>{api.error}</Text>
          </Centered>
        )}
        {!splashDone && <AnimatedSplash onDone={finishSplash} />}
      </View>
    </ThemeProvider>
  );
}

function Loading() {
  return (
    <Centered>
      <ActivityIndicator accessibilityLabel="Cargando" color={palette.primary} />
    </Centered>
  );
}

function RootNavigator() {
  const { state, authedRequest } = useSession();
  usePushNotifications(authedRequest, state.status === 'signedIn' ? state.user.id : null);

  if (state.status === 'loading') return <Loading />;

  const signedIn = state.status === 'signedIn';
  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerTintColor: palette.primaryPressed,
        headerStyle: { backgroundColor: palette.surface },
        headerTitleStyle: { fontFamily: fonts.semibold, color: palette.text },
        contentStyle: { backgroundColor: palette.background },
      }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" options={{ title: 'Cóbrale' }} />
        <Stack.Screen name="cobros/nuevo" options={{ title: 'Nuevo cobro', presentation: 'modal' }} />
        <Stack.Screen name="cobros/[id]" options={{ title: 'Cobro' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="entrar" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: palette.background,
  },
  error: { fontFamily: fonts.regular, fontSize: 16, textAlign: 'center', color: palette.danger },
});
