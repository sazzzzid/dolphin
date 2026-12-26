import { useState } from 'react';

import { useSessionStore } from '@/core/auth';

/** Who is signed in. Keeps the last answer after signing out, while the page is still leaving. */
export function useSignedInEmail(): string | null {
  const email = useSessionStore((state) => (state.status === 'signedIn' ? state.user.email : null));
  const [lastEmail, setLastEmail] = useState(email);

  if (email && email !== lastEmail) setLastEmail(email);

  return email ?? lastEmail;
}
