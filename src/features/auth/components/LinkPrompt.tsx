import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Button, Text } from '@/shared/components/ui';

type LinkPromptProps = {
  question: string;
  linkTitle: string;
  onPress: () => void;
};

/** A question with a link after it, such as "Already have an account? Sign in". */
export function LinkPrompt({ question, linkTitle, onPress }: LinkPromptProps): ReactElement {
  return (
    <View className="flex-row flex-wrap items-center justify-center">
      <Text variant="bodySm" className="text-foreground-secondary">
        {question}
      </Text>
      <Button
        title={linkTitle}
        variant="ghost"
        accessibilityRole="link"
        onPress={onPress}
        className="px-1"
      />
    </View>
  );
}
