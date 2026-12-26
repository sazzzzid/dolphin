import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import Svg, { Circle, Path } from 'react-native-svg';

import { themes } from '@/shared/theme';

import { CARD_COLORS } from '../constants';

const { primary, background } = themes.neon.colors;
const HOLES = [
  { cx: 115, cy: 47 },
  { cx: 56, cy: 149 },
  { cx: 174, cy: 149 },
];

/** The weight plate in the corner of the card. */
export function CardPlate(): ReactElement {
  return (
    <View style={styles.plate}>
      <Svg width={230} height={230} viewBox="0 0 230 230">
        <Circle cx={115} cy={115} r={112} fill={CARD_COLORS.plate} />
        <Circle cx={115} cy={115} r={96} fill={CARD_COLORS.plateInside} />
        {HOLES.map((hole) => (
          <Circle key={hole.cx} {...hole} r={15} fill={CARD_COLORS.plate} />
        ))}
        <Circle cx={115} cy={115} r={36} fill={CARD_COLORS.plate} />
        <Circle cx={115} cy={115} r={17} fill={background} />
        <Path
          d="M12 146A108 108 0 0 1 55 25"
          fill="none"
          stroke={primary}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { position: 'absolute', right: -112, top: -62, opacity: 0.6 },
});
