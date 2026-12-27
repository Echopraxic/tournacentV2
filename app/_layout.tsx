import { useEffect, useRef } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Aleo_800ExtraBold } from '@expo-google-fonts/aleo/800ExtraBold';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StripeProvider } from '@/lib/stripe-rn';
import * as Notifications from 'expo-notifications';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';

const STRIPE_PK = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

const SCREEN_MAP: Record<string, string> = {
  home: '/(tabs)',
  tasks: '/(tabs)/tasks',
  wallet: '/(tabs)/wallet',
  leaderboard: '/(tabs)/leaderboard',
};

// Keep the splash up until the headline font is ready, so text never jumps
SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { theme, mode } = useTheme();
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="join" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      {/* Follows the in-app theme, not the phone's */}
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    </>
  );
}

export default function RootLayout() {
  useFrameworkReady();
  const [fontsLoaded, fontError] = useFonts({ Aleo_800ExtraBold });
  const ready = fontsLoaded || !!fontError;
  const router = useRouter();
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    // Navigate to the relevant tab when the user taps a notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const screen = response.notification.request.content.data?.screen as string | undefined;
        const path = screen ? SCREEN_MAP[screen] : null;
        if (path) router.push(path as any);
      }
    );
    return () => {
      responseListener.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    // GestureHandlerRootView must be the outermost native view for RNGH to work.
    // ThemeProvider sits inside so useTheme() is available everywhere in the tree.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StripeProvider publishableKey={STRIPE_PK} urlScheme="tournacent" merchantIdentifier="merchant.com.tournacent.app">
      <ThemeProvider defaultMode="light">
        <AuthProvider>
          <Navigation />
        </AuthProvider>
      </ThemeProvider>
      </StripeProvider>
    </GestureHandlerRootView>
  );
}
