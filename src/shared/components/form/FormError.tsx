import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CircleAlert } from 'lucide-react-native';

import { Text } from '@/shared/components/ui';
import { useAnnounce } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { Fold } from '../layout/Fold';

function ErrorMessage({ message }: { message: string }): ReactElement {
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

type FormErrorProps = {
  /** Left out while the field is fine. */
  message: string | undefined;
  /** The space above the message, as padding. It folds away too. */
  className?: string;
};

/** The place for an error under a field. It unfolds, so what is below doesn't jump. */
export function FormError({ message, className }: FormErrorProps): ReactElement {
  return (
    <Fold isOpen={Boolean(message)}>
      {message ? (
        <View className={cn('pt-2', className)}>
          <ErrorMessage message={message} />
        </View>
      ) : null}
    </Fold>
  );
}
