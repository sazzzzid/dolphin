import { useState } from 'react';

import { setSignInEmail } from '@/core/auth';

type EmailStep = {
  /** Where the link went. Stays filled in when the user goes back to change it. */
  sentTo: string | null;
  isSent: boolean;
  markSent: (email: string) => void;
  changeEmail: () => void;
};

/** The two steps of asking for a link: type an email, then "Check your email". */
export function useEmailStep(): EmailStep {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const markSent = (email: string) => {
    setSentTo(email);
    setIsSent(true);
    setSignInEmail(email);
  };

  return { sentTo, isSent, markSent, changeEmail: () => setIsSent(false) };
}
