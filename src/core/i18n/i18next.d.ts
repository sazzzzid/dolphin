import 'i18next';

import type { resources } from './resources';

declare module 'i18next' {
  // Makes `pnpm run typecheck` fail for a key that isn't in the English catalog.
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: (typeof resources)['en'];
  }
}
