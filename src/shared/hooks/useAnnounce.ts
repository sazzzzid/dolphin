import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Reads a message out to screen reader users when it appears or changes. */
export function useAnnounce(message: string): void {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
