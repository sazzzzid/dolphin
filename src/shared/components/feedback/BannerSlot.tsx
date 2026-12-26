import type { ComponentProps, ReactElement } from 'react';
import { View } from 'react-native';

import { Fold } from '../layout/Fold';
import { Banner } from './Banner';

type BannerSlotProps = {
  banner: ComponentProps<typeof Banner> | null;
  /** The space around the banner, as padding. It folds away too. */
  className?: string;
};

/** The place for a banner that comes and goes. It unfolds, so what is below doesn't jump. */
export function BannerSlot({ banner, className }: BannerSlotProps): ReactElement {
  return (
    <Fold isOpen={banner !== null}>
      {banner ? (
        <View className={className}>
          <Banner {...banner} />
        </View>
      ) : null}
    </Fold>
  );
}
