import { secureStorage } from '@/core/storage/secure';

import { HEALTH_ANSWERS, INTERESTS } from '../schemas/answers.schema';
import { forgetUnsaved, readUnsaved, writeUnsaved } from '../services/unsavedStorage.service';

const phone = new Map<string, string>();
const store = (value: unknown) => phone.set('profile_answers', JSON.stringify(value));

beforeEach(() => {
  phone.clear();
  jest.spyOn(secureStorage, 'get').mockImplementation(async (key) => phone.get(key) ?? null);
  jest.spyOn(secureStorage, 'set').mockImplementation(async (key, value) => {
    phone.set(key, value);
  });
  jest.spyOn(secureStorage, 'remove').mockImplementation(async (key) => {
    phone.delete(key);
  });
});
afterEach(() => jest.restoreAllMocks());

it('reads what the earlier version of the app has stored', async () => {
  store({ userId: 'maya', answers: { name: 'Maya', health: ['knee'] } });
  expect(await readUnsaved('maya')).toEqual({ name: 'Maya', health: ['knee'] });
});

it('deletes the answers of someone else', async () => {
  store({ userId: 'zoe', answers: { health: ['knee'] } });
  expect(await readUnsaved('maya')).toEqual({});
  expect(phone.size).toBe(0);
});

it('leaves out a damaged answer, and keeps the others', async () => {
  store({ userId: 'maya', answers: { name: 'Maya', goal: 'fly', heightCm: 'tall', extra: 1 } });
  expect(await readUnsaved('maya')).toEqual({ name: 'Maya' });
});

it.each(['not json', 'null', '[]', '{"answers":{}}'])('starts empty with %s', async (text) => {
  phone.set('profile_answers', text);
  expect(await readUnsaved('maya')).toEqual({});
});

it('starts empty when the phone refuses to read', async () => {
  jest.spyOn(secureStorage, 'get').mockRejectedValue(new Error('locked'));
  expect(await readUnsaved('maya')).toEqual({});
});

it('removes the entry when nothing is left', async () => {
  await writeUnsaved('maya', { health: ['knee'] });
  expect(phone.size).toBe(1);
  await writeUnsaved('maya', {});
  expect(phone.size).toBe(0);
});

it('writes in order, also when the first write is slow', async () => {
  jest.spyOn(secureStorage, 'set').mockImplementationOnce(async (key, value) => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    phone.set(key, value);
  });
  await Promise.all([writeUnsaved('maya', { name: 'old' }), writeUnsaved('maya', { name: 'new' })]);
  expect(await readUnsaved('maya')).toEqual({ name: 'new' });
});

it('goes on after the phone refused to write', async () => {
  jest.spyOn(secureStorage, 'set').mockRejectedValueOnce(new Error('full'));
  await writeUnsaved('maya', { name: 'lost' });
  await writeUnsaved('maya', { name: 'kept' });
  expect(await readUnsaved('maya')).toEqual({ name: 'kept' });
});

it('forgets only the user who signed out', async () => {
  await writeUnsaved('maya', { name: 'Maya' });
  await forgetUnsaved('zoe');
  expect(phone.size).toBe(1);
  await forgetUnsaved('maya');
  expect(phone.size).toBe(0);
});

it('stays under the 2 KB that SecureStore is made for, even with the longest answers', async () => {
  await writeUnsaved('3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f', {
    // The longest name, in letters that take three bytes each.
    name: 'म'.repeat(100),
    goal: 'improveStamina',
    birthDate: '1998-03-14',
    sex: 'preferNotToSay',
    heightCm: 167.64000000000001,
    weightKg: 199.5,
    targetWeightKg: 188.5,
    weeklyPaceKg: 0.25,
    experience: 'intermediate',
    trainingDays: 7,
    workoutMinutes: 120,
    activity: 'veryActive',
    interests: [...INTERESTS],
    health: [...HEALTH_ANSWERS],
  });
  const bytes = new TextEncoder().encode(phone.get('profile_answers')).length;
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThan(2_048);
});
