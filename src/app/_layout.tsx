import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect, useMemo } from 'react';
import { LogBox, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BackgroundEffects } from '@/components/BackgroundEffects';
import { StoreProvider, useStore } from '@/lib/store';
import { ThemeProvider, useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Expo Go prints notices about *remote* push notifications. Post only uses local,
// silent notifications, which work in Expo Go, so these notices are not relevant.
LogBox.ignoreLogs(['expo-notifications', '`expo-notifications`', '[expo-notifications]']);

function ThemedApp() {
  const { state, ready } = useStore();
  return (
    <ThemeProvider mode={state.settings.theme} accent={state.settings.accent}>
      <Navigation ready={ready} />
    </ThemeProvider>
  );
}

function Navigation({ ready }: { ready: boolean }) {
  const c = useTheme();
  const navTheme = useMemo(() => {
    const base = c.isLight ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.primary },
    };
  }, [c]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.bg }} />;

  return (
    <NavThemeProvider value={navTheme}>
      <StatusBar style={c.isLight ? 'dark' : 'light'} />
      <BackgroundEffects />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="stages" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="fast/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="custom-plan" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="water" />
        <Stack.Screen name="tracker/[kind]" />
        <Stack.Screen name="program/[id]" />
        <Stack.Screen name="settings" />
      </Stack>
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  useEffect(() => {
    if (fontError) SplashScreen.hide();
  }, [fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemedApp />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
