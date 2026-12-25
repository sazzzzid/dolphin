import type { ReactElement } from 'react';

import { useLinkToken, ResetPasswordScreen } from '@/features/auth';

export default function ResetPasswordRoute(): ReactElement {
  const token = useLinkToken();

  // The key starts over when a newer link opens while an older one is still on screen.
  return <ResetPasswordScreen key={token} token={token} />;
}
