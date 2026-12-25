import type { ReactElement } from 'react';

import { type LinkKind, type LinkRequest, useResendLink } from '../hooks/useResendLink';
import { LinkSent } from './LinkSent';

type CheckEmailProps = {
  email: string;
  kind: LinkKind;
  /** Sends another link. */
  request: LinkRequest;
  onChangeEmail: () => void;
};

/** The step after a link was sent. */
export function CheckEmail({ email, request, ...rest }: CheckEmailProps): ReactElement {
  const resend = useResendLink(email, request);

  return <LinkSent email={email} resend={resend} {...rest} />;
}
