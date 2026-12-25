import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CircleCheck } from 'lucide-react-native';

import { useSessionStore } from '@/core/auth';
import { Screen } from '@/shared/components/layout/Screen';
import { Button, Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';

import { useLogout } from '../hooks/useLogout';

export function AccountScreen(): ReactElement {
  const { colors } = useTheme();
  const email = useSessionStore((state) => (state.status === 'signedIn' ? state.user.email : null));
  const { mutate: logout, isPending } = useLogout();

  return (
    <Screen className="px-4">
      <Text variant="h1" className="mb-6 mt-5">
        Account
      </Text>
      <View className="gap-1 rounded-lg border border-border bg-surface px-4 py-3">
        <Text className="font-semibold">{email}</Text>
        <View className="flex-row items-center gap-2">
          <CircleCheck size={16} color={colors.success} />
          <Text variant="bodySm" className="text-foreground-secondary">
            Email verified
          </Text>
        </View>
      </View>
      <Button
        title="Sign out"
        variant="secondary"
        isLoading={isPending}
        onPress={() => logout()}
        className="mt-6"
      />
    </Screen>
  );
}
