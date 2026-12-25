import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CircleAlert } from 'lucide-react-native';

import { Text } from '@/shared/components/ui';
import { useAnnounce } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';

/** An error under a field. */
export function FormError({ message }: { message: string }): ReactElement {
  const { colors } = useTheme();

  useAnnounce(message);

  return (
    <View className="flex-row gap-2">
      <View className="h-5 justify-center">
        <CircleAlert size={16} color={colors.destructive} />
      </View>
      <Text variant="bodySm" accessibilityRole="alert" className="flex-1 text-destructive">
        {message}
      </Text>
    </View>
  );
}
