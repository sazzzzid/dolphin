import { Platform } from 'react-native';

import * as Haptics from 'expo-haptics';

async function play(ios: () => Promise<void>, android: Haptics.AndroidHaptics): Promise<void> {
  try {
    await (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : ios());
  } catch {
    // Some phones can't vibrate. It is an extra, so nobody has to know.
  }
}

/** Short vibrations. They follow the phone's own setting for them. */
export const haptics = {
  tap: () =>
    void play(
      () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
      Haptics.AndroidHaptics.Keyboard_Tap,
    ),
  /** For every line of a ruler that passes. Lighter than `tap`. */
  tick: () => void play(Haptics.selectionAsync, Haptics.AndroidHaptics.Segment_Frequent_Tick),
  success: () =>
    void play(
      () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      Haptics.AndroidHaptics.Confirm,
    ),
  error: () =>
    void play(
      () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
      Haptics.AndroidHaptics.Reject,
    ),
};
