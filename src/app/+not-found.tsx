import type { ReactElement } from 'react';

import { Unmatched } from 'expo-router';

export default function NotFoundRoute(): ReactElement {
  return <Unmatched />;
}
