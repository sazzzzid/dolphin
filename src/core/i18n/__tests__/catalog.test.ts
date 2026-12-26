import { i18n } from '../index';
import { pickLanguage } from '../pickLanguage';
import { resources } from '../resources';

type FileSystem = {
  readdirSync: (folder: string, options: { recursive: true; encoding: 'utf8' }) => string[];
  readFileSync: (file: string, encoding: 'utf8') => string;
};

// Node's own types aren't installed, because the app itself never runs in Node.
const { readdirSync, readFileSync } = jest.requireActual<FileSystem>('fs');

const PLURAL = /_(zero|one|two|few|many|other)$/;

function listKeys(node: object, path = ''): string[] {
  return Object.entries(node).flatMap(([name, value]: [string, unknown]) =>
    typeof value === 'object' && value !== null
      ? listKeys(value, `${path}${name}.`)
      : [`${path}${name}`],
  );
}

const withoutPlural = (keys: string[]) => [...new Set(keys.map((key) => key.replace(PLURAL, '')))];

function readSource(): string {
  return readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'))
    .map((file) => readFileSync(`src/${file}`, 'utf8'))
    .join('\n');
}

const english = Object.entries(resources.en);

it.each(Object.keys(resources))('has every text in "%s"', (language) => {
  const catalog = Object.entries(resources).find(([code]) => code === language)?.[1] ?? {};
  // Languages have different plural forms, so only the rest of the key has to match.
  expect(withoutPlural(listKeys(catalog)).sort()).toEqual(
    withoutPlural(listKeys(resources.en)).sort(),
  );
});

it('has no text that nothing uses', () => {
  const source = readSource();
  const unused = english.flatMap(([namespace, texts]) =>
    withoutPlural(listKeys(texts))
      .filter((key) => !source.includes(`'${key}'`) && !source.includes(`'${namespace}:${key}'`))
      .map((key) => `${namespace}:${key}`),
  );
  expect(unused).toEqual([]);
});

it.each([
  [0, '0 days', 'None picked', 'About 0 weeks at this pace.'],
  [1, '1 day', '1 picked', 'About 1 week at this pace.'],
  [2, '2 days', '2 picked', 'About 2 weeks at this pace.'],
  [5, '5 days', '5 picked', 'About 5 weeks at this pace.'],
])('counts %d', (count, days, picked, weeks) => {
  expect(i18n.t('onboarding:days', { count })).toBe(days);
  expect(i18n.t('onboarding:picked', { count })).toBe(picked);
  expect(i18n.t('onboarding:question.target.weeks', { count })).toBe(weeks);
});

it('shows a name as it is written', () => {
  const name = 'Zoë O’Neil & <Co> $t(common:back) {{x}}';
  expect(i18n.t('home:header.greetingWithName', { name })).toBe(`Hi, ${name}`);
});

it('takes the first language of the phone that the app has', () => {
  expect(pickLanguage(['bn', 'en'])).toBe('en');
  expect(pickLanguage(['bn', null])).toBe('en');
  expect(pickLanguage([])).toBe('en');
});
