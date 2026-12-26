import { useTranslation } from 'react-i18next';

type ErrorText = (
  key: string | undefined,
  values?: Record<string, string | number>,
) => string | undefined;

/**
 * Turns the message of a form error into text. Our schemas use translation keys as messages. Anything
 * else is a default message of Zod, which users must never see.
 */
export function useErrorText(): ErrorText {
  const { t } = useTranslation(['errors']);

  return (key, values = {}) => (key ? t(key, t('unknown'), values) : undefined);
}
