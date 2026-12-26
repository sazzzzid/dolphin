import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { Screen } from '@/shared/components/layout/Screen';
import { Spinner, Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';

export function VerifyingEmail(): ReactElement {
  const { t } = useTranslation(['auth']);
  const { colors } = useTheme();

  return (
    <Screen className="items-center px-4">
      <View className="flex-1" />
      <Spinner size={32} color={colors.primary} />
      <View className="flex-1 pt-6">
        <Text variant="h3" accessibilityLiveRegion="polite" className="text-center">
          {t('verifyEmail.verifying')}
        </Text>
      </View>
    </Screen>
  );
}
