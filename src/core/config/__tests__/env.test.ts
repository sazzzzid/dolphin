import { parseEnv, resolveDevApiUrl } from '../env';

describe('parseEnv', () => {
  it('removes a trailing slash from the API URL', () => {
    const env = parseEnv({
      EXPO_PUBLIC_APP_ENV: 'development',
      EXPO_PUBLIC_API_URL: 'http://localhost:3000/',
    });
    expect(env.EXPO_PUBLIC_API_URL).toBe('http://localhost:3000');
  });

  it('rejects http outside development', () => {
    expect(() =>
      parseEnv({
        EXPO_PUBLIC_APP_ENV: 'production',
        EXPO_PUBLIC_API_URL: 'http://api.example.com',
      }),
    ).toThrow('Must use https outside development');
  });

  it.each([
    ['help@example.com', 'help@example.com'],
    ['', undefined],
    [undefined, undefined],
  ])('reads the optional support email %s as %s', (value, expected) => {
    const env = parseEnv({
      EXPO_PUBLIC_APP_ENV: 'development',
      EXPO_PUBLIC_API_URL: 'http://localhost:3000',
      EXPO_PUBLIC_SUPPORT_EMAIL: value,
    });
    expect(env.EXPO_PUBLIC_SUPPORT_EMAIL).toBe(expected);
  });

  it('explains how to fix a missing file', () => {
    expect(() => parseEnv({})).toThrow('Copy .env.example to .env.local');
  });
});

describe('resolveDevApiUrl', () => {
  it.each([
    ['http://localhost:3000', '192.168.1.5:8081', 'http://192.168.1.5:3000'],
    ['http://localhost:3000', undefined, 'http://localhost:3000'],
    ['http://localhost:3000', 'abc.exp.direct', 'http://localhost:3000'],
    ['https://api.example.com', '192.168.1.5:8081', 'https://api.example.com'],
    ['http://localhost.example.com', '192.168.1.5:8081', 'http://localhost.example.com'],
    ['http://localhost:3000', '127.0.0.1:8081', 'http://127.0.0.1:3000'],
  ])('%s with Metro at %s → %s', (apiUrl, metroHost, expected) => {
    expect(resolveDevApiUrl(apiUrl, metroHost)).toBe(expected);
  });

  it('uses the address of the computer when an Android emulator reaches Metro through localhost', () => {
    const resolve = (metroHost: string) =>
      resolveDevApiUrl('http://localhost:3000', metroHost, true);
    expect(resolve('127.0.0.1:8081')).toBe('http://10.0.2.2:3000');
    expect(resolve('192.168.1.5:8081')).toBe('http://192.168.1.5:3000');
  });
});
