import { router } from 'expo-router';

/**
 * Leaves a finished step, such as a used link, so Back can't return to it. The start route then opens
 * sign in, or the app when someone is signed in.
 */
export function leaveAuthStep(): void {
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace('/');
}

/** Returns to the login screen that is already open, with what was typed. */
export function returnToSignIn(): void {
  router.dismissTo('/login');
}
