import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Image } from '@/shared/theme/interop';

import { CardFace } from './CardFace';

/** Only seen for a moment, while the card spins. */
export function CardBack(): ReactElement {
  return (
    <CardFace isMember={false}>
      <View className="flex-1 items-center justify-center">
        <Image
          source={require('@assets/images/logo.png')}
          contentFit="contain"
          className="h-24 w-44"
        />
      </View>
    </CardFace>
  );
}
