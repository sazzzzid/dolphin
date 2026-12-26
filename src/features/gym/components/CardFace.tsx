import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { vars } from 'nativewind';

import { themes, toCssVars } from '@/shared/theme';

import { CARD_COLORS } from '../constants';

/** A real card doesn't change with the theme of the phone, so its texts never do either. */
const CARD_THEME = vars(toCssVars(themes.neon.colors));

type CardFaceProps = { isMember: boolean; children: ReactNode };

/** One side of the card. */
export function CardFace({ isMember, children }: CardFaceProps): ReactElement {
  return (
    <View style={[CARD_THEME, styles.face]} className="flex-1 overflow-hidden rounded-card">
      {children}
      <View
        style={isMember ? undefined : styles.edge}
        className={
          isMember
            ? 'absolute inset-0 rounded-card border-2 border-primary'
            : 'absolute inset-0 rounded-card border'
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  face: { backgroundImage: CARD_COLORS.background },
  edge: { borderColor: CARD_COLORS.edge },
});
