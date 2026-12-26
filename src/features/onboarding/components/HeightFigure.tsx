import { type ReactElement, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import { MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../constants';

const SMALLEST = 0.62;
const TALLEST = 0.98;
const BODY =
  'M75 76c36 0 52 14 55 44l7 92c1 14-19 16-21 3l-9-72v104l-6 138c-1 16-22 16-23 0l-3-116-3 116c-1 16-22 16-23 0l-6-138V143l-9 72c-2 13-22 11-21-3l7-92c3-30 19-44 55-44z';

/** A person who grows and shrinks with the height. `null` leaves the size as it is. */
export function HeightFigure({ heightCm }: { heightCm: number | null }): ReactElement {
  const { colors } = useTheme();
  const [shownCm, setShownCm] = useState(heightCm ?? MIN_HEIGHT_CM);
  if (heightCm !== null && heightCm !== shownCm) setShownCm(heightCm);

  const progress = (shownCm - MIN_HEIGHT_CM) / (MAX_HEIGHT_CM - MIN_HEIGHT_CM);
  const scale = SMALLEST + progress * (TALLEST - SMALLEST);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="min-h-0 flex-1 items-center"
    >
      <View style={[styles.figure, { transform: [{ scale }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 150 400" preserveAspectRatio="xMidYMax meet">
          <Circle cx={75} cy={38} r={30} fill={colors.borderStrong} />
          <Path d={BODY} fill={colors.borderStrong} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // It stands on the ground, so it only grows upwards.
  figure: { flex: 1, aspectRatio: 150 / 400, transformOrigin: 'bottom' },
});
