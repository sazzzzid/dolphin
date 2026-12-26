import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/components/layout/Screen';
import { Button, Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';

import { useLogout } from '../hooks/useLogout';
import { useSignedInEmail } from '../hooks/useSignedInEmail';

export function AccountScreen(): ReactElement {
  const { t } = useTranslation(['auth', 'common']);
  const { colors } = useTheme();
  const email = useSignedInEmail();
  const { mutate: logout, isPending } = useLogout();

  return (
    <Screen className="px-4">
      <Text variant="h1" className="mb-6 mt-5">
        {t('account.title')}
      </Text>
      <View className="gap-1 rounded-lg border border-border bg-surface px-4 py-3">
        <Text className="font-semibold">{email}</Text>
        <View className="flex-row items-center gap-2">
          <CircleCheck size={16} color={colors.success} />
          <Text variant="bodySm" className="text-foreground-secondary">
            {t('account.emailVerified')}
          </Text>
        </View>
      </View>
      <Button
        title={t('common:signOut')}
        variant="secondary"
        isLoading={isPending}
        onPress={() => logout()}
        className="mt-6"
      />
    </Screen>
  );
}
