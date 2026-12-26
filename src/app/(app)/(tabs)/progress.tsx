import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';

import { EmptyTabScreen } from '@/features/home';

export default function ProgressRoute(): ReactElement {
  const { t } = useTranslation(['home']);

  return <EmptyTabScreen title={t('tab.progress')} />;
}
