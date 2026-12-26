import 'react-native-gesture-handler';
import '../../global.css';

import { type ReactElement, useEffect, useState } from 'react';
import { View } from 'react-native';

import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { resumeSession, startSession, useSessionStore } from '@/core/auth';
import { LaunchProblemScreen, MIN_OPENING_MS, OpeningScreen, useRouteGuard } from '@/features/auth';
import { AppProviders } from '@/providers';
import { SLIDING_PAGES, STILL_PAGES } from '@/shared/constants/navigation';
import { useAppActive } from '@/shared/hooks';
import { motion } from '@/shared/theme';

void SplashScreen.preventAutoHideAsync();
// Short, because the opening screen under it looks the same.
SplashScreen.setOptions({ duration: motion.fast, fade: true });

/** The start route draws nothing. It only opens the first real screen. */
const START_PATH = '/';

type NavigatorProps = {
  isSignedIn: boolean;
  /** Off while the opening screen fades out, because the page under it should lie still. */
  isAnimated: boolean;
};

function Navigator({ isSignedIn, isAnimated }: NavigatorProps): ReactElement {
  const { canOpenApp, canOpenSignIn } = useRouteGuard(isSignedIn);

  return (
    <Stack screenOptions={isAnimated ? SLIDING_PAGES : STILL_PAGES}>
      <Stack.Protected guard={canOpenApp}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={canOpenSignIn}>
        {/* From the other side, because signing out goes back. */}
        <Stack.Screen
          name="(auth)"
          options={isAnimated ? { animation: 'ios_from_left' } : undefined}
        />
      </Stack.Protected>
      {/* Email links open whether or not someone is signed in. */}
      <Stack.Screen name="(links)" />
      <Stack.Screen name="index" options={{ animation: 'none' }} />
    </Stack>
  );
}

function Root(): ReactElement {
  const status = useSessionStore((state) => state.status);
  const pathname = usePathname();
  const [hasSeenLoader, setHasSeenLoader] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [isReopening, setIsReopening] = useState(false);
  const [isAnimated, setIsAnimated] = useState(false);
  const isOpening = !hasSeenLoader || status === 'starting' || status === 'restoring';
  const hasProblem = !isOpening && (status === 'offline' || status === 'failed');
  const hasFirstScreen = !isOpening && (hasProblem || pathname !== START_PATH);

  // Later the app may pass through the start route again, and then the logo must not come back.
  if (hasFirstScreen && !hasOpened) setHasOpened(true);
  // A retry starts over, so the logo covers the empty start route again.
  if (isOpening && hasOpened) {
    setHasOpened(false);
    setIsReopening(true);
    setIsAnimated(false);
  }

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

  useEffect(() => {
    if (!hasOpened) return;
    const timer = setTimeout(() => setIsAnimated(true), motion.base);
    return () => clearTimeout(timer);
  }, [hasOpened]);

  // The connection may be back, or the login may have been ended on another device.
  useAppActive(() => void resumeSession());

  return (
    <View className="flex-1">
      {hasProblem ? <LaunchProblemScreen problem={status} /> : null}
      {isOpening || hasProblem ? null : (
        <Navigator isSignedIn={status === 'signedIn'} isAnimated={isAnimated} />
      )}
      {isOpening || !hasOpened ? (
        <OpeningScreen fadesIn={isReopening} onLogoReady={() => SplashScreen.hide()} />
      ) : null}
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
