import { type Language, resources } from './resources';

const FALLBACK: Language = 'en';

const isSupported = (code: string | null): code is Language => code !== null && code in resources;

/** The first language of the phone's list that the app has texts for. */
export function pickLanguage(phoneLanguages: readonly (string | null)[]): Language {
  return phoneLanguages.find(isSupported) ?? FALLBACK;
}
