import { AppError, type AppErrorCode } from '@/core/errors';

import { mergeAnswers, withoutWrongTarget } from '../services/answers.service';
import { SaveQueue } from '../services/saveQueue.service';

import type { ProfileAnswers } from '../schemas/answers.schema';
import type { Profile } from '../schemas/profile.schema';

type Reply = {
  sent: ProfileAnswers;
  accept: () => Promise<void>;
  fail: (error: AppError) => Promise<void>;
};

const settle = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
};
const failure = (code: AppErrorCode, options = {}) => new AppError(code, 'Test', options);
const refusal = (...fields: string[]) =>
  failure('VALIDATION', { fieldErrors: Object.fromEntries(fields.map((field) => [field, 'x'])) });

/** A queue with a backend that answers only when the test says so. */
function open(stored: ProfileAnswers = {}, savedAtFirst: ProfileAnswers = {}) {
  let server = savedAtFirst;
  let cache = savedAtFirst;
  const requests: Reply[] = [];
  const kept: ProfileAnswers[] = [];
  const reload = jest.fn();
  const queue = new SaveQueue(stored, {
    send: (sent) =>
      new Promise<Profile>((resolve, reject) => {
        requests.push({
          sent,
          accept: async () => {
            server = withoutWrongTarget({ ...server, ...sent });
            resolve({ answers: server, isComplete: false });
            await settle();
          },
          fail: async (error) => {
            reject(error);
            await settle();
          },
        });
      }),
    getSaved: () => cache,
    setSaved: async (profile) => {
      cache = profile.answers;
    },
    reload,
    keep: (unsaved) => void kept.push(unsaved),
  });
  const request = (index: number): Reply => {
    const found = requests[index];
    if (!found) throw new Error(`There are only ${requests.length} requests`);
    return found;
  };
  return {
    queue,
    requests,
    request,
    reload,
    onPhone: () => kept.at(-1),
    state: () => queue.getState(),
    shown: () => mergeAnswers(cache, queue.getState().unsaved),
    server: () => server,
    changeOnServer: (answers: ProfileAnswers) => {
      server = { ...server, ...answers };
      cache = server;
    },
  };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('the order of saves', () => {
  it('sends one request at a time, and then everything that came in between', async () => {
    const { queue, requests, request, state, onPhone } = open();
    queue.save({ name: 'Maya' });
    queue.save({ goal: 'stayFit' });
    queue.save({ sex: 'female' });
    expect(requests).toHaveLength(1);
    expect(onPhone()).toEqual({ name: 'Maya', goal: 'stayFit', sex: 'female' });

    await request(0).accept();
    expect(requests.map(({ sent }) => sent)).toEqual([
      { name: 'Maya' },
      { goal: 'stayFit', sex: 'female' },
    ]);
    expect(state().saveState).toBe('saving');
    expect(onPhone()).toEqual({ goal: 'stayFit', sex: 'female' });

    await request(1).accept();
    expect(requests).toHaveLength(2);
    expect(state()).toEqual({ unsaved: {}, refused: {}, saveState: 'saved' });
    expect(onPhone()).toEqual({});
  });

  it('never lets an older reply replace a newer answer', async () => {
    const { queue, request, shown, server } = open();
    queue.save({ name: 'Maya' });
    queue.save({ name: 'Maya Rao' });
    await request(0).accept();
    expect(shown().name).toBe('Maya Rao');
    expect(request(1).sent).toEqual({ name: 'Maya Rao' });
    await request(1).accept();
    expect(server().name).toBe('Maya Rao');
  });

  it('sends the first answer again when it was changed and changed back during a save', async () => {
    const { queue, requests, request, state } = open({}, { name: 'Maya' });
    queue.save({ name: 'Zoe' });
    // Looks saved, but "Zoe" is on its way.
    queue.save({ name: 'Maya' });
    await request(0).accept();
    expect(request(1).sent).toEqual({ name: 'Maya' });
    await request(1).accept();
    expect(requests).toHaveLength(2);
    expect(state().saveState).toBe('saved');
  });

  it('does not send what the backend has already, so health gives no new consent', () => {
    const { queue, requests } = open({}, { health: ['knee', 'asthma'], heightCm: 167.64 });
    queue.save({ health: ['asthma', 'knee'], heightCm: 167.64000000000001 });
    expect(requests).toHaveLength(0);
  });

  it('knows an empty list from no answer', async () => {
    const { queue, request, state } = open();
    queue.save({ interests: [], health: [] });
    expect(request(0).sent).toEqual({ interests: [], health: [] });
    await request(0).accept();
    expect(state().saveState).toBe('saved');
  });
});

describe('answers from an earlier start', () => {
  it('are uploaded in one request, and then removed from the phone', async () => {
    const stored: ProfileAnswers = { name: 'Maya', goal: 'stayFit', health: ['knee'] };
    const { queue, requests, request, onPhone } = open(stored);
    expect(requests).toHaveLength(0);
    queue.retry();
    expect(request(0).sent).toEqual(stored);
    expect(onPhone()).toEqual(stored);
    await request(0).accept();
    expect(onPhone()).toEqual({});
    expect(requests).toHaveLength(1);
  });

  it('are removed without a request when they had arrived after all', () => {
    const { queue, requests, onPhone } = open({ health: ['knee'] }, { health: ['knee'] });
    queue.retry();
    expect(requests).toHaveLength(0);
    expect(onPhone()).toEqual({});
  });

  it.each<[string, ProfileAnswers]>([
    ['a goal without one', { goal: 'stayFit', weightKg: 70 }],
    ['the wrong side of the weight', { goal: 'buildMuscle', weightKg: 70 }],
    ['no weight', { goal: 'loseFat' }],
    ['no goal', { weightKg: 70 }],
  ])('leave out a target with %s', (_reason, answers) => {
    const { queue, request } = open({ ...answers, targetWeightKg: 65, weeklyPaceKg: 0.5 });
    queue.retry();
    expect(request(0).sent).toEqual(answers);
  });

  it.each<ProfileAnswers>([{ targetWeightKg: 65 }, { weeklyPaceKg: 0.5 }])(
    'never send half a target: %j',
    (half) => {
      const { queue, requests } = open(half, { goal: 'loseFat', weightKg: 70 });
      queue.retry();
      expect(requests).toHaveLength(0);
    },
  );
});

describe('a save that fails', () => {
  it.each(['NETWORK', 'TIMEOUT', 'SERVER', 'CONTRACT', 'UNKNOWN'] as const)(
    '%s: keeps the answers, and waits for a reason to try again',
    async (code) => {
      const { queue, requests, request, state, onPhone } = open();
      queue.save({ name: 'Maya' });
      await request(0).fail(failure(code));
      jest.advanceTimersByTime(3_600_000);
      expect(requests).toHaveLength(1);
      expect(state().saveState).toBe('failed');
      expect(onPhone()).toEqual({ name: 'Maya' });

      queue.save({ goal: 'stayFit' });
      expect(request(1).sent).toEqual({ name: 'Maya', goal: 'stayFit' });
      await request(1).fail(failure(code));
      queue.retry();
      queue.retry();
      expect(requests).toHaveLength(3);
      await request(2).accept();
      expect(state().saveState).toBe('saved');
    },
  );

  it('sends an answer that was changed back, because the lost request may have arrived', async () => {
    const { queue, request, state } = open({}, { name: 'Maya' });
    queue.save({ name: 'Zoe' });
    await request(0).fail(failure('TIMEOUT'));
    queue.save({ name: 'Maya' });
    expect(request(1).sent).toEqual({ name: 'Maya' });
    await request(1).accept();
    expect(state().saveState).toBe('saved');
  });
});

describe('too many requests', () => {
  it('waits as long as the backend says, also when there are new answers', async () => {
    const { queue, requests, request, state } = open();
    queue.save({ name: 'Maya' });
    await request(0).fail(failure('RATE_LIMITED', { retryAfterSec: 30 }));
    expect(state().saveState).toBe('waiting');
    queue.save({ goal: 'stayFit' });
    queue.retry();
    jest.advanceTimersByTime(29_999);
    expect(requests).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(request(1).sent).toEqual({ name: 'Maya', goal: 'stayFit' });
  });

  it('goes on by itself only once', async () => {
    const { queue, requests, request, state } = open();
    queue.save({ name: 'Maya' });
    await request(0).fail(failure('RATE_LIMITED', { retryAfterSec: 5 }));
    jest.advanceTimersByTime(5_000);
    await request(1).fail(failure('RATE_LIMITED', { retryAfterSec: 5 }));
    queue.retry();
    expect(requests).toHaveLength(2);
    jest.advanceTimersByTime(3_600_000);
    expect(requests).toHaveLength(2);
    expect(state().saveState).toBe('failed');
    queue.retry();
    await request(2).accept();
    expect(state().saveState).toBe('saved');
  });

  it('waits a minute when the backend does not say how long', async () => {
    const { queue, requests, request } = open();
    queue.save({ name: 'Maya' });
    await request(0).fail(failure('RATE_LIMITED'));
    jest.advanceTimersByTime(59_999);
    expect(requests).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(requests).toHaveLength(2);
  });
});

describe('a refused answer', () => {
  it('is taken out, and the others are saved', async () => {
    const { queue, requests, request, state, onPhone, server, reload } = open({
      name: 'Maya',
      birthDate: '2020-01-01',
      interests: ['yoga'],
    });
    queue.retry();
    await request(0).fail(refusal('birthDate', 'interests.1'));
    expect(request(1).sent).toEqual({ name: 'Maya' });
    expect(onPhone()).toEqual({ name: 'Maya' });
    await request(1).accept();
    expect(server()).toEqual({ name: 'Maya' });
    expect(state()).toEqual({
      unsaved: {},
      refused: { birthDate: '2020-01-01', interests: ['yoga'] },
      saveState: 'saved',
    });
    expect(requests).toHaveLength(2);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('is never sent again as it is, but a corrected one is', async () => {
    const { queue, requests, request, state } = open();
    queue.save({ birthDate: '2020-01-01' });
    await request(0).fail(refusal('birthDate'));
    queue.save({ birthDate: '2020-01-01' });
    queue.retry();
    expect(requests).toHaveLength(1);
    expect(state().refused).toEqual({ birthDate: '2020-01-01' });

    queue.save({ birthDate: '1998-03-14' });
    expect(state().refused).toEqual({});
    expect(request(1).sent).toEqual({ birthDate: '1998-03-14' });
  });

  it('gives an answer that was changed in the meantime its own chance', async () => {
    const { queue, request, state } = open();
    queue.save({ name: 'x' });
    queue.save({ name: 'Maya' });
    await request(0).fail(refusal('name'));
    expect(state().refused).toEqual({});
    expect(request(1).sent).toEqual({ name: 'Maya' });
  });

  it('keeps the target and its pace together', async () => {
    const saved: ProfileAnswers = { goal: 'loseFat', weightKg: 70 };
    const { queue, requests, request, state } = open({}, saved);
    queue.save({ targetWeightKg: 65, weeklyPaceKg: 0.5 });
    await request(0).fail(refusal('targetWeightKg'));
    expect(state().refused).toEqual({ targetWeightKg: 65, weeklyPaceKg: 0.5 });
    expect(requests).toHaveLength(1);

    queue.save({ targetWeightKg: 60, weeklyPaceKg: 0.5 });
    expect(request(1).sent).toEqual({ targetWeightKg: 60, weeklyPaceKg: 0.5 });
    expect(state().refused).toEqual({});
  });

  it('takes a target along when its weight is refused', async () => {
    const { queue, request, state } = open({
      goal: 'loseFat',
      weightKg: 70,
      targetWeightKg: 65,
      weeklyPaceKg: 0.5,
    });
    queue.retry();
    await request(0).fail(refusal('weightKg'));
    expect(state().refused).toEqual({ weightKg: 70 });
    expect(request(1).sent).toEqual({ goal: 'loseFat' });
  });

  it.each<ProfileAnswers>([{ goal: 'stayFit' }, { weightKg: 80 }])(
    'gives a refused target another chance after %j',
    async (change) => {
      const { queue, request, state } = open({}, { goal: 'loseFat', weightKg: 70 });
      const target = { targetWeightKg: 65, weeklyPaceKg: 0.5 };
      queue.save(target);
      await request(0).fail(refusal('targetWeightKg'));
      expect(state().refused).toEqual(target);
      queue.save(change);
      expect(state().refused).toEqual({});
    },
  );

  it('is not asked again when the goal no longer needs it', async () => {
    const { queue, request, state } = open({}, { goal: 'loseFat', weightKg: 70 });
    queue.save({ targetWeightKg: 65, weeklyPaceKg: 0.5 });
    queue.save({ goal: 'stayFit' });
    await request(0).fail(refusal('targetWeightKg'));
    expect(state().refused).toEqual({});
    expect(request(1).sent).toEqual({ goal: 'stayFit' });
  });

  it.each([{}, { fieldErrors: { shoeSize: 'x' } }])(
    'does not repeat a request that was refused without a reason it knows: %j',
    async (options) => {
      const { queue, requests, request, state } = open();
      queue.save({ name: 'Maya' });
      await request(0).fail(failure('VALIDATION', options));
      queue.resume();
      queue.save({ name: 'Maya' });
      expect(requests).toHaveLength(1);
      expect(state()).toMatchObject({ unsaved: { name: 'Maya' }, saveState: 'failed' });
      queue.save({ goal: 'stayFit' });
      expect(requests).toHaveLength(2);
      // Only when the user asks for it, because the button has to do something.
      await request(1).fail(failure('VALIDATION', options));
      queue.resume();
      expect(requests).toHaveLength(2);
      queue.retry();
      expect(requests).toHaveLength(3);
    },
  );
});

describe('changing the goal and back', () => {
  const saved: ProfileAnswers = {
    goal: 'loseFat',
    weightKg: 72.5,
    targetWeightKg: 67.5,
    weeklyPaceKg: 0.5,
  };

  it('asks for a new target once the backend has cleared the old one', async () => {
    const { queue, request, shown } = open({}, saved);
    expect(queue.save({ goal: 'stayFit' }).targetWeightKg).toBeUndefined();
    await request(0).accept();
    expect(queue.save({ goal: 'loseFat' }).targetWeightKg).toBeUndefined();
    await request(1).accept();
    expect(shown().targetWeightKg).toBeUndefined();
  });

  it('keeps the target when the backend never heard of the other goal', () => {
    const { queue, requests } = open({}, { ...saved, goal: undefined });
    expect(requests).toHaveLength(0);
    expect(queue.save({ goal: 'loseFat' }).targetWeightKg).toBe(67.5);
  });

  it.each(['while it is sent', 'offline'])(
    'saves the target again when changed back %s',
    async (when) => {
      const { queue, requests, request, shown, server, state } = open({}, saved);
      queue.save({ goal: 'stayFit' });
      if (when === 'offline') await request(0).fail(failure('NETWORK'));
      expect(queue.save({ goal: 'loseFat' })).toEqual(saved);
      if (when !== 'offline') await request(0).accept();
      expect(shown()).toEqual(saved);
      expect(requests.at(-1)?.sent).toEqual({
        goal: 'loseFat',
        targetWeightKg: 67.5,
        weeklyPaceKg: 0.5,
      });
      await request(1).accept();
      expect(server()).toEqual(saved);
      expect(state().saveState).toBe('saved');
    },
  );

  it('drops an unsaved target with the goal it belongs to', async () => {
    const { queue, request, state } = open({}, { goal: 'loseFat', weightKg: 70 });
    queue.save({ targetWeightKg: 65, weeklyPaceKg: 0.5 });
    await request(0).fail(failure('NETWORK'));
    queue.save({ goal: 'getStronger' });
    expect(request(1).sent).toEqual({ goal: 'getStronger' });
    await request(1).accept();
    expect(state().saveState).toBe('saved');
  });

  it('follows a weight that another phone has changed', () => {
    const { queue, shown, changeOnServer } = open({}, saved);
    changeOnServer({ weightKg: 60, targetWeightKg: undefined, weeklyPaceKg: undefined });
    expect(shown().targetWeightKg).toBeUndefined();
    expect(queue.save({ targetWeightKg: 55, weeklyPaceKg: 0.5 }).targetWeightKg).toBe(55);
  });
});

describe('after signing out', () => {
  it.each(['accept', 'fail'] as const)('ignores a late reply: %s', async (outcome) => {
    const { queue, requests, request, state, onPhone, shown } = open();
    queue.save({ health: ['knee'] });
    const before = onPhone();
    const listener = jest.fn();
    queue.subscribe(listener);
    queue.stop();
    await (outcome === 'accept' ? request(0).accept() : request(0).fail(refusal('health')));
    queue.retry();
    queue.save({ name: 'Late' });
    expect(listener).not.toHaveBeenCalled();
    expect(onPhone()).toBe(before);
    expect(requests).toHaveLength(1);
    expect(state().refused).toEqual({});
    expect(shown().name).toBeUndefined();
  });

  it('does not wake up after waiting', async () => {
    const { queue, requests, request } = open();
    queue.save({ name: 'Maya' });
    await request(0).fail(failure('RATE_LIMITED', { retryAfterSec: 5 }));
    queue.stop();
    jest.advanceTimersByTime(60_000);
    expect(requests).toHaveLength(1);
  });
});
