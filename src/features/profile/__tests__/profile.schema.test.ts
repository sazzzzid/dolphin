import {
  ACTIVITY_LEVELS,
  ANSWER_KEYS,
  EXPERIENCE_LEVELS,
  GOALS,
  HEALTH_ANSWERS,
  INTERESTS,
  type ProfileAnswers,
  SEX_ANSWERS,
} from '../schemas/answers.schema';
import { profileReplySchema, saveRequestSchema } from '../schemas/profile.schema';
import { emptyReply } from './profileReply';

/** What is really sent. */
const toJson = (answers: ProfileAnswers) =>
  JSON.parse(JSON.stringify(saveRequestSchema.parse(answers)));
const read = (reply: object) => profileReplySchema.parse({ ...emptyReply, ...reply }).answers;

const PAIRS: [ProfileAnswers, object][] = [
  [{ goal: 'loseFat' }, { goal: 'lose_fat' }],
  [{ goal: 'buildMuscle' }, { goal: 'build_muscle' }],
  [{ goal: 'getStronger' }, { goal: 'get_stronger' }],
  [{ goal: 'improveStamina' }, { goal: 'improve_stamina' }],
  [{ goal: 'stayFit' }, { goal: 'stay_fit' }],
  [{ sex: 'female' }, { sex: 'female' }],
  [{ sex: 'male' }, { sex: 'male' }],
  [{ sex: 'preferNotToSay' }, { sex: 'prefer_not_to_say' }],
  [{ activity: 'sitting' }, { activity: 'sitting' }],
  [{ activity: 'onFeet' }, { activity: 'on_feet' }],
  [{ activity: 'veryActive' }, { activity: 'very_active' }],
  ...EXPERIENCE_LEVELS.map((experience): [ProfileAnswers, object] => [
    { experience },
    { experience },
  ]),
  [{ interests: [...INTERESTS] }, { interests: [...INTERESTS] }],
  [
    { health: [...HEALTH_ANSWERS] },
    {
      health: [
        'none',
        'knee',
        'lower_back',
        'shoulder',
        'neck',
        'heart_condition',
        'high_blood_pressure',
        'diabetes',
        'asthma',
        'other',
        'prefer_not_to_say',
      ],
    },
  ],
  [
    { interests: [], health: [] },
    { interests: [], health: [] },
  ],
  [
    { name: 'Zoë', birthDate: '1998-03-14', heightCm: 172, weightKg: 72.5 },
    { name: 'Zoë', birthDate: '1998-03-14', heightCm: 172, weightKg: 72.5 },
  ],
  [
    { targetWeightKg: 67.5, weeklyPaceKg: 0.25, trainingDays: 4, workoutMinutes: 45 },
    { targetWeightKg: 67.5, weeklyPaceKg: 0.25, trainingDays: 4, workoutMinutes: 45 },
  ],
];

it.each(PAIRS)('writes and reads %j', (answers, api) => {
  expect(toJson(answers)).toEqual(api);
  expect(JSON.parse(JSON.stringify(read(api)))).toEqual(answers);
});

it('tests every value there is', () => {
  const tested = PAIRS.map(([answers]) => answers);
  expect(tested.flatMap(({ goal }) => goal ?? [])).toEqual([...GOALS]);
  expect(tested.flatMap(({ sex }) => sex ?? [])).toEqual([...SEX_ANSWERS]);
  expect(tested.flatMap(({ activity }) => activity ?? [])).toEqual([...ACTIVITY_LEVELS]);
  expect(new Set(tested.flatMap((answers) => Object.keys(answers)))).toEqual(new Set(ANSWER_KEYS));
});

it('reads null as no answer, and an empty list as an answer', () => {
  const answers = read({ interests: [] });
  expect(answers.interests).toEqual([]);
  expect(ANSWER_KEYS.filter((key) => answers[key] !== undefined)).toEqual(['interests']);
});

it('never sends null, or anything that was left out', () => {
  expect(toJson({ name: 'Maya', goal: undefined, health: undefined })).toEqual({ name: 'Maya' });
});

it('keeps working when a newer backend knows more values', () => {
  expect(read({ goal: 'run_a_marathon', interests: ['yoga', 'climbing'], shoeSize: 42 })).toEqual(
    expect.objectContaining({ goal: undefined, interests: ['yoga'] }),
  );
});

it.each([{ name: undefined }, { heightCm: '172' }, { isComplete: null }, { health: 'knee' }])(
  'refuses a reply of the wrong shape: %j',
  (wrong) => {
    expect(profileReplySchema.safeParse({ ...emptyReply, ...wrong }).success).toBe(false);
  },
);
