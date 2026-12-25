import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { StatusBar } from 'expo-status-bar';
import Animated, { FadeOut } from 'react-native-reanimated';

import { Spinner } from '@/shared/components/ui';
import { DEFAULT_THEME, motion, themes } from '@/shared/theme';

import { Logo } from '../components/Logo';

// Always these colours, whatever theme the user chose, because it continues the splash screen.
const { background, primary } = themes[DEFAULT_THEME].colors;

type OpeningScreenProps = {
  /**
   * The logo is loaded, so the splash screen can go without a blink. It must not wait until the logo
   * is drawn: Android draws nothing while the splash screen is up, so that would never happen.
   */
  onLogoReady: () => void;
};

/**
 * Lies on top of the app while it starts and while the stored login is checked, then fades out. The
 * logo has the size and place it has on the splash screen (`app.config.ts`).
 */
export function OpeningScreen({ onLogoReady }: OpeningScreenProps): ReactElement {
  return (
    <Animated.View exiting={FadeOut.duration(motion.base)} style={styles.cover}>
      <StatusBar style="light" />
      <View>
        <Logo onReady={onLogoReady} />
        {/* Hangs below the logo without moving it out of the centre. */}
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Opening FitMyFeat"
          className="absolute inset-x-0 top-full items-center pt-8"
        >
          <Spinner size={24} color={primary} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: background,
  },
});
