import type { HealthAnswer } from '../schemas/profileSetup.schema';
import { toggle, toggleHealth } from '../services/choices.service';

it('adds an answer, and takes it away again', () => {
  expect(toggle(['yoga'], 'boxing')).toEqual(['yoga', 'boxing']);
  expect(toggle(['yoga', 'boxing'], 'yoga')).toEqual(['boxing']);
});

it.each<[HealthAnswer[], HealthAnswer, HealthAnswer[]]>([
  [['knee', 'asthma'], 'none', ['none']],
  [['knee'], 'preferNotToSay', ['preferNotToSay']],
  [['none'], 'preferNotToSay', ['preferNotToSay']],
  [['preferNotToSay'], 'knee', ['knee']],
  [['knee'], 'neck', ['knee', 'neck']],
  [['none'], 'none', []],
])('turns %j and a tap on "%s" into %j', (answers, tapped, expected) => {
  expect(toggleHealth(answers, tapped)).toEqual(expected);
});
