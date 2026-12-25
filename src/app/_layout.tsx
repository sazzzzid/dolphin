import 'react-native-gesture-handler';
import '../../global.css';

import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { resumeSession, startSession, useSessionStore } from '@/core/auth';
import { LaunchProblemScreen, MIN_OPENING_MS, OpeningScreen } from '@/features/auth';
import { AppProviders } from '@/providers';
import { useAppActive } from '@/shared/hooks';
import { motion } from '@/shared/theme';

void SplashScreen.preventAutoHideAsync();
// Short, because the opening screen under it looks the same.
SplashScreen.setOptions({ duration: motion.fast, fade: true });

/** The start route draws nothing. It only opens the first real screen. */
const START_PATH = '/';

function Navigator({ isSignedIn }: { isSignedIn: boolean }): ReactElement {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'none' }}>
      <Stack.Screen name="index" />
      {/* Email links open whether or not someone is signed in. */}
      <Stack.Screen name="(links)" options={{ animation: 'default' }} />
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

function Root(): ReactElement {
  const status = useSessionStore((state) => state.status);
  const pathname = usePathname();
  const [hasSeenLoader, setHasSeenLoader] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const isOpening = !hasSeenLoader || status === 'starting' || status === 'restoring';
  const hasProblem = !isOpening && (status === 'offline' || status === 'failed');
  const hasFirstScreen = !isOpening && (hasProblem || pathname !== START_PATH);

  // Later the app passes through the start route again, and then the logo must not come back.
  if (hasFirstScreen && !hasOpened) setHasOpened(true);

  useEffect(() => {
    void startSession();
    const timer = setTimeout(() => setHasSeenLoader(true), MIN_OPENING_MS);
    return () => clearTimeout(timer);
  }, []);

  // Normally the opening screen has done this already. The app must never stay behind the splash
  // screen because of an image.
  useEffect(() => {
    if (hasOpened) SplashScreen.hide();
  }, [hasOpened]);

  // The connection may be back, or the login may have been ended on another device.
  useAppActive(() => void resumeSession());

  return (
    <View className="flex-1">
      {hasProblem ? <LaunchProblemScreen problem={status} /> : null}
      {isOpening || hasProblem ? null : <Navigator isSignedIn={status === 'signedIn'} />}
      {isOpening || !hasOpened ? <OpeningScreen onLogoReady={() => SplashScreen.hide()} /> : null}
    </View>
  );
}

export default function RootLayout(): ReactElement {
  return (
    <AppProviders>
      <Root />
    </AppProviders>
  );
}
