import type { ReactElement } from 'react';
import { View, type ViewProps } from 'react-native';

import { cn } from '@/shared/utils/cn';

type ProgressBarProps = Omit<ViewProps, 'children'> & {
  value: number;
  max: number;
  accessibilityLabel: string;
  className?: string;
};

export function ProgressBar({ value, max, className, ...rest }: ProgressBarProps): ReactElement {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
      className={cn('h-1.5 overflow-hidden rounded-sm bg-border', className)}
      {...rest}
    >
      <View className="h-full rounded-sm bg-primary" style={{ width: `${(value / max) * 100}%` }} />
    </View>
  );
}
