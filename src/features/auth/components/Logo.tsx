import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';

import { Image } from '@/shared/theme/interop';

type LogoProps = {
  /** Called once it is ready to draw, or failed to load. */
  onReady?: () => void;
};

export function Logo({ onReady }: LogoProps): ReactElement {
  const { t } = useTranslation(['auth']);
  return (
    <Image
      source={require('@assets/images/logo.png')}
      contentFit="contain"
      onLoad={onReady}
      onError={onReady}
      accessibilityRole="image"
      accessibilityLabel={t('logo')}
      className="h-24 w-44"
    />
  );
}
