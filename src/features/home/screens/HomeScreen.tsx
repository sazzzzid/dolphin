import type { ReactElement } from 'react';

import { Screen } from '@/shared/components/layout/Screen';

/** Only has the header and footer around it. What goes here isn't designed yet. */
export function HomeScreen(): ReactElement {
  return <Screen edges={[]} />;
}
