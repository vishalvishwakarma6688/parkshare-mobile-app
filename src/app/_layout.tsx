import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
} from '@expo-google-fonts/ibm-plex-mono';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DefaultTheme, router, Stack, ThemeProvider, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { FontFamilies, Palette, ROUTES } from '@/constants';
import { QueryProvider, SocketProvider } from '@/providers';
import { useAuthStore } from '@/store';

SplashScreen.preventAutoHideAsync();
SystemUI.setBackgroundColorAsync(Palette.canvas).catch(() => undefined);

const NavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Palette.canvas,
    card: Palette.surface,
    border: Palette.border,
    primary: Palette.spruce900,
    text: Palette.ink,
  },
  fonts: {
    regular: { fontFamily: FontFamilies.regular, fontWeight: '400' as const },
    medium: { fontFamily: FontFamilies.medium, fontWeight: '500' as const },
    bold: { fontFamily: FontFamilies.bold, fontWeight: '700' as const },
    heavy: { fontFamily: FontFamilies.extrabold, fontWeight: '800' as const },
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });
  const fontsReady = fontsLoaded || Boolean(fontError);

  const hydrate = useAuthStore((state) => state.hydrate);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const segments = useSegments();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Auto-route based on persisted auth state so signed-in users never re-enter OTP
  useEffect(() => {
    if (!isHydrated) return;

    const currentRoute = segments[0] as string | undefined;
    const isOnAuthEntry =
      !currentRoute || currentRoute === 'index' || currentRoute === 'login' || currentRoute === 'verify-otp';

    if (isAuthenticated && isOnAuthEntry) {
      if (user?.name) {
        router.replace(ROUTES.HOME);
      } else {
        router.replace(ROUTES.ROLE_SELECT);
      }
    }
  }, [isHydrated, isAuthenticated, user?.name, segments]);

  useEffect(() => {
    if (isHydrated && fontsReady) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [isHydrated, fontsReady]);

  // Keep splash screen up until auth storage & fonts finish loading
  if (!isHydrated || !fontsReady) {
    return <View style={styles.root} />;
  }

  return (
    <View style={styles.root}>
      <ThemeProvider value={NavigationTheme}>
        <QueryProvider>
          <SocketProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Palette.canvas },
                // Keep previous screen warm & prevent blank/black flash during back pop
                freezeOnBlur: false,
                // Smooth native transition across iOS & Android without fragment redraw flash
                animation: Platform.OS === 'android' ? 'fade' : 'default',
                gestureEnabled: true,
              }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="login" />
              <Stack.Screen name="verify-otp" />
              <Stack.Screen name="role-select" />
              <Stack.Screen name="home" />
              <Stack.Screen name="search" />
              <Stack.Screen name="add-spot" />
              <Stack.Screen name="kyc-vehicles" />
              <Stack.Screen name="bookings" />
              <Stack.Screen name="wallet" />
              <Stack.Screen name="passes-alerts" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="profile" />
              <Stack.Screen name="security" />
              <Stack.Screen name="spot/[id]" />
              <Stack.Screen name="host-spot/[id]" />
              <Stack.Screen name="host-analytics" />
              <Stack.Screen name="booking/[id]" />
              <Stack.Screen name="chat/[bookingId]" />
            </Stack>
          </SocketProvider>
        </QueryProvider>
      </ThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
});
