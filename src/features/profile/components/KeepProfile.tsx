import { type ReactElement, type ReactNode, useState } from 'react';

import { ProfileContext, useProfile } from '../hooks/useProfile';
import { useProfileLoading } from '../hooks/useProfileLoading';

/**
 * Goes around the signed-in pages. After signing out they stay on screen for a moment while they
 * slide away, and until then they keep what they show.
 */
export function KeepProfile({ children }: { children: ReactNode }): ReactElement {
  const profile = useProfile();
  const { status } = useProfileLoading();
  const [kept, setKept] = useState(profile);
  if (status === 'ready' && kept !== profile) setKept(profile);

  return <ProfileContext value={kept}>{children}</ProfileContext>;
}
