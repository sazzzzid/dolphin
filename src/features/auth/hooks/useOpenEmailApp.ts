import { useState } from 'react';
import { Platform } from 'react-native';

import * as Linking from 'expo-linking';

// Apple Mail's inbox. Android can only open an inbox with a native package we don't have, so there
// the email app opens on a new message.
const EMAIL_APP_URL = Platform.select({ ios: 'message://', default: 'mailto:' });

type OpenEmailApp = { hasFailed: boolean; openEmailApp: () => Promise<void> };

/** Opens the email app, or a new message when there is an address. */
export function useOpenEmailApp(to?: string): OpenEmailApp {
  const [hasFailed, setHasFailed] = useState(false);

  const openEmailApp = async () => {
    try {
      await Linking.openURL(to ? `mailto:${to}` : EMAIL_APP_URL);
      setHasFailed(false);
    } catch {
      // No email app is installed. The screen tells the user.
      setHasFailed(true);
    }
  };

  return { hasFailed, openEmailApp };
}
