import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { motion } from '@/shared/theme';
import type { HeightUnit } from '@/shared/utils';
import { cn } from '@/shared/utils/cn';

const SEGMENT_WIDTH = 96;

type SegmentProps = {
  title: string;
  accessibilityLabel: string;
  isSelected: boolean;
  onPress: () => void;
};

function Segment({ title, accessibilityLabel, isSelected, onPress }: SegmentProps): ReactElement {
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      {...focusRing}
      style={[styles.segment, focusRing.style]}
      className="min-h-12 items-center justify-center rounded-md"
    >
      <Text variant="button" className={cn(!isSelected && 'text-foreground-secondary')}>
        {title}
      </Text>
    </Pressable>
  );
}

type UnitSwitchProps = {
  units: readonly HeightUnit[];
  value: HeightUnit;
  onChange: (unit: HeightUnit) => void;
};

/** Screen readers say the whole name, such as "Centimetres". */
const UNIT_KEY = {
  cm: { title: 'units:symbol.cm', name: 'unitSwitch.cm' },
  ft: { title: 'units:symbol.ft', name: 'unitSwitch.ft' },
} as const;

/** Switches how a number is shown, such as cm or ft. */
export function UnitSwitch({ units, value, onChange }: UnitSwitchProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const isMotionReduced = useReducedMotion();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('unitSwitch.label')}
      className="flex-row self-center rounded-lg border border-border bg-surface px-1"
    >
      <Animated.View
        style={[
          styles.segment,
          styles.thumb,
          {
            transform: [{ translateX: units.indexOf(value) * SEGMENT_WIDTH }],
            transitionDuration: isMotionReduced ? 0 : motion.base,
          },
        ]}
      >
        <View className="flex-1 rounded-md bg-border-strong" />
      </Animated.View>
      {units.map((unit) => (
        <Segment
          key={unit}
          title={t(UNIT_KEY[unit].title)}
          accessibilityLabel={t(UNIT_KEY[unit].name)}
          isSelected={unit === value}
          onPress={() => onChange(unit)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { width: SEGMENT_WIDTH },
  thumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    transitionProperty: 'transform',
    transitionTimingFunction: 'ease-out',
  },
});
