import { renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useAskRefusedAgain } from '../hooks/useAskRefusedAgain';

import type { ProfileAnswers } from '@/features/profile';

let mockProfile: { refused: ProfileAnswers; refusedStep: string | null };
let mockSegments: string[] = [];
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useSegments: () => mockSegments,
}));
jest.mock('@/features/profile', () => ({ useProfile: () => mockProfile }));

const TABS = ['(app)', '(tabs)', 'home'];

beforeEach(() => {
  jest.mocked(router.push).mockClear();
  mockSegments = TABS;
  mockProfile = { refused: { birthDate: '2020-01-01' }, refusedStep: 'birth-date' };
});

it('asks for an answer that was refused behind the opening screen', async () => {
  await renderHook(() => useAskRefusedAgain());
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/profile-setup/[step]',
    params: { step: 'birth-date' },
  });
});

it('asks once for each refusal', async () => {
  const { rerender } = await renderHook(() => useAskRefusedAgain());
  mockSegments = ['(app)', 'profile-setup', '[step]'];
  await rerender(undefined);
  mockSegments = TABS;
  await rerender(undefined);
  expect(router.push).toHaveBeenCalledTimes(1);
  mockProfile = { refused: { name: 'x' }, refusedStep: 'name' };
  await rerender(undefined);
  expect(router.push).toHaveBeenCalledTimes(2);
});

it('leaves someone alone who is not on the tabs, or has nothing refused', async () => {
  mockSegments = ['(app)', 'join-gym'];
  const { rerender } = await renderHook(() => useAskRefusedAgain());
  mockSegments = TABS;
  mockProfile = { refused: {}, refusedStep: null };
  await rerender(undefined);
  expect(router.push).not.toHaveBeenCalled();
});
