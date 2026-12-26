import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { pickLanguage } from './pickLanguage';
import { resources } from './resources';

void i18n.use(initReactI18next).init({
  resources,
  lng: pickLanguage(getLocales().map(({ languageCode }) => languageCode)),
  fallbackLng: 'en',
  defaultNS: 'common',
  // The texts are part of the app, so they are ready before the first screen is drawn.
  initAsync: false,
  // React Native shows text as it is. Escaping would turn an apostrophe in a name into "&#39;".
  interpolation: { escapeValue: false },
});

export { i18n };
