import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/components/ui';

type NoteProps = {
  title?: string;
  text: string;
};

/** A quiet box that explains what an answer means. Read out again when it changes. */
export function Note({ title, text }: NoteProps): ReactElement {
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      className="gap-0.5 rounded-lg bg-surface px-4 py-3.5"
    >
      {title ? (
        <Text variant="h3" accessibilityRole="none">
          {title}
        </Text>
      ) : null}
      <Text variant="bodySm" className="text-foreground-secondary">
        {text}
      </Text>
    </View>
  );
}
