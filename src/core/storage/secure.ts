import * as SecureStore from 'expo-secure-store';

/** The only file that touches expo-secure-store. */
const SECURE_KEYS = {
  REFRESH_TOKEN: 'refresh_token',
  /** Fills in the sign-in form when a session ends. Removed when the user signs out. */
  LAST_EMAIL: 'last_email',
  /**
   * Only the answers of profile setup that the backend doesn't have yet. They can hold health
   * details, so they can't go in the normal storage. Removed one by one as they are saved, and when
   * the user signs out. The only JSON here: see the exception in `security-auth.md`.
   */
  PROFILE_ANSWERS: 'profile_answers',
} as const;

type SecureKey = (typeof SECURE_KEYS)[keyof typeof SECURE_KEYS];

const OPTIONS: SecureStore.SecureStoreOptions = {
  // Never copied to iCloud or another device.
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const secureStorage = {
  keys: SECURE_KEYS,
  get: (key: SecureKey): Promise<string | null> => SecureStore.getItemAsync(key, OPTIONS),
  set: (key: SecureKey, value: string): Promise<void> =>
    SecureStore.setItemAsync(key, value, OPTIONS),
  remove: (key: SecureKey): Promise<void> => SecureStore.deleteItemAsync(key, OPTIONS),
};
