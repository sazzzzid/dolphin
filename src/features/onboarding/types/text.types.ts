import type { ParseKeys, TFunction } from 'i18next';

/** A text of this feature. */
export type TextKey = ParseKeys<['onboarding']>;

/** What `useTranslation(['onboarding', 'units'])` returns, for services that put texts together. */
export type Translate = TFunction<['onboarding', 'units']>;
