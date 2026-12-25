import type { ReactElement } from 'react';

import { useLinkToken, VerifyEmailScreen } from '@/features/auth';

export default function VerifyEmailRoute(): ReactElement {
  const token = useLinkToken();

  // The key starts over when a newer link opens while an older one is still on screen.
  return <VerifyEmailScreen key={token} token={token} />;
}
