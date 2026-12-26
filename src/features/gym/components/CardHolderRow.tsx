import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

import type { CardHolder } from '../hooks/useMembershipCard';

/** The bottom of the card: whose it is, and a dot for each question of profile setup. */
export function CardHolderRow({ name, doneCount, stepCount }: CardHolder): ReactElement {
  return (
    <View style={styles.row} className="flex-row items-center justify-between gap-3">
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={styles.name}
        className="shrink font-heading font-semibold"
      >
        {name}
      </Text>
      {doneCount > 0 ? (
        <View className="flex-row gap-1">
          {Array.from({ length: stepCount }, (_, step) => (
            <View
              key={step}
              style={styles.dot}
              className={cn('rounded-full bg-border-strong', step < doneCount && 'bg-primary')}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 18, right: 18, bottom: 10, height: 26 },
  name: { fontSize: 20, lineHeight: 25 },
  dot: { width: 7, height: 7 },
});
