import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { WHEEL_ROW_HEIGHT, WHEEL_ROWS_BESIDE_BAND } from '../constants';

/** The outline of the band. It lies over all wheels that stand next to each other. */
export function WheelBand(): ReactElement {
  return (
    <View
      pointerEvents="none"
      style={styles.band}
      className="absolute inset-x-0 rounded-md border-2 border-primary"
    />
  );
}

const styles = StyleSheet.create({
  band: { top: WHEEL_ROW_HEIGHT * WHEEL_ROWS_BESIDE_BAND, height: WHEEL_ROW_HEIGHT },
});
