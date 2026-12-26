import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ProfileProvider } from '../components/ProfileProvider';

import type { ReactElement } from 'react';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-sqlite/kv-store', () => ({}));

// Its types aren't installed, because the app itself never uses it.
const { renderToString } = jest.requireActual<{ renderToString: (page: ReactElement) => string }>(
  'react-dom/server',
);

// An email link that is opened in a browser is drawn on the server first.
it('can be drawn on the server', () => {
  const queryClient = new QueryClient();
  const html = renderToString(
    <QueryClientProvider client={queryClient}>
      <ProfileProvider>page</ProfileProvider>
    </QueryClientProvider>,
  );
  queryClient.clear();
  expect(html).toBe('page');
});
