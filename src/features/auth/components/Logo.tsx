import type { ReactElement } from 'react';

import { Image } from '@/shared/theme/interop';

type LogoProps = {
  /** Called once it is ready to draw, or failed to load. */
  onReady?: () => void;
};

export function Logo({ onReady }: LogoProps): ReactElement {
  return (
    <Image
      source={require('@assets/images/logo.png')}
      contentFit="contain"
      onLoad={onReady}
      onError={onReady}
      accessibilityRole="image"
      accessibilityLabel="FitMyFeat"
      className="h-24 w-44"
    />
  );
}
