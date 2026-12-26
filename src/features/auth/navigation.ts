import { type Href, router } from 'expo-router';

/**
 * The first page. Everyone who is signed in gets the gym page, because the backend can't say yet who
 * has a gym.
 */
export function startPath(isSignedIn: boolean): Href {
  return isSignedIn ? '/join-gym' : '/login';
}

/** Returns to the login screen that is already open, with what was typed. */
export function returnToSignIn(): void {
  router.dismissTo('/login');
}
