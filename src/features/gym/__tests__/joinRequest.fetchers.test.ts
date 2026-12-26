import type { JoinRequestApi } from '../types/joinRequest.types';

const CODES = { gymCode: '0427', memberCode: '0163' };

function loadApi(appEnv: string): JoinRequestApi {
  jest.resetModules();
  jest.doMock('@/core/config', () => ({
    env: { EXPO_PUBLIC_APP_ENV: appEnv },
    API_BASE_URL: 'https://api.example.com/v1',
  }));
  return jest.requireActual<{ joinRequestApi: JoinRequestApi }>('../fetchers/joinRequest.fetchers')
    .joinRequestApi;
}

it('uses the mock while developing', async () => {
  await expect(loadApi('development').send(CODES)).resolves.toMatchObject({ status: 'accepted' });
});

it('never approves anyone in a production build', async () => {
  const api = loadApi('production');
  await expect(api.fetch()).resolves.toBeNull();
  await expect(api.send(CODES)).rejects.toMatchObject({ code: 'SERVER' });
  await expect(api.cancel()).rejects.toMatchObject({ code: 'SERVER' });
});
