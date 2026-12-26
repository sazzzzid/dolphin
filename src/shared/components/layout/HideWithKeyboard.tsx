import type { ReactElement, ReactNode } from 'react';

import { useKeyboardVisible } from '@/shared/hooks';

import { Fold } from './Fold';

/**
 * Folds its content away while the keyboard is open, to make room for a form. The content stays
 * mounted, so an image in it doesn't load again when it comes back.
 */
export function HideWithKeyboard({ children }: { children: ReactNode }): ReactElement {
  return <Fold isOpen={!useKeyboardVisible()}>{children}</Fold>;
}
