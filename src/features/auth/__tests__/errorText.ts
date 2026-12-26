import { i18n } from '@/core/i18n';

import { AUTH_ERRORS } from '../constants';

/** What the user reads for each error. */
export const errorText = (name: keyof typeof AUTH_ERRORS): string => i18n.t(AUTH_ERRORS[name]);
