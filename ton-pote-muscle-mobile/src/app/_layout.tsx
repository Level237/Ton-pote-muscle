import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import 'react-native-reanimated';

import CustomSplashScreen from '@/components/common/CustomSplashScreen';
import { applyDefaultTypography } from '@/constants/typography';
import { getAccountPreferences } from '@/features/account/preferences';
import { peekBootTarget, readSession, resolveBootTarget, type BootTarget } from '@/features/auth/session';
import {
  initLocalNotifications,
  syncWorkoutReminders,
} from '@/features/notifications/localNotifications';
import WelcomeScreen from '@/features/onboarding/screens/WelcomeScreen';
import { useColorScheme } from '@/hooks/use-color-scheme';
import * as Notifications from 'expo-notifications';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: 'index',
};

type Phase = 'splash' | 'welcome' | 'app';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [phase, setPhase] = useState<Phase>('splash');
  const [target, setTarget] = useState<BootTarget | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      applyDefaultTypography();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    let cancelled = false;
    let splashTimer: ReturnType<typeof setTimeout> | undefined;

    resolveBootTarget()
      .then((next) => {
        if (cancelled) {
          return;
        }
        setTarget(next);
        SplashScreen.hideAsync();
        if (next === 'intro') {
          splashTimer = setTimeout(() => {
            if (!cancelled) {
              setPhase('welcome');
            }
          }, 1500);
          return;
        }
        setPhase('app');
      })
      .catch(() => {
        if (!cancelled) {
          setTarget('intro');
          setPhase('welcome');
          SplashScreen.hideAsync();
        }
      });

    return () => {
      cancelled = true;
      if (splashTimer) {
        clearTimeout(splashTimer);
      }
    };
  }, []);

  useEffect(() => {
    if (phase !== 'welcome') {
      return;
    }
    const welcomeTimer = setTimeout(() => setPhase('app'), 4000);
    return () => clearTimeout(welcomeTimer);
  }, [phase]);

  useEffect(() => {
    initLocalNotifications();
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = response.notification.request.content.data?.route;
      if (typeof route === 'string' && route.startsWith('/')) {
        router.push(route as '/(home)');
      }
    });
    return () => responseSub.remove();
  }, []);

  useEffect(() => {
    if (phase === 'app' && target === 'dashboard' && getAccountPreferences().reminders) {
      void syncWorkoutReminders(true);
    }
  }, [phase, target]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || peekBootTarget() !== 'dashboard') {
        return;
      }
      readSession().then((session) => {
        if (!session) {
          router.replace('/(auth)');
        }
      });
    });
    return () => subscription.remove();
  }, []);

  if (phase === 'splash' || target === null || (!fontsLoaded && !fontError)) {
    return <CustomSplashScreen />;
  }

  if (phase === 'welcome') {
    return <WelcomeScreen />;
  }



  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
            animation: 'none',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen name="(home)" options={{ headerShown: false }} />
        <Stack.Screen name="(goal)" options={{ headerShown: false }} />
        <Stack.Screen name="(workout)" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
