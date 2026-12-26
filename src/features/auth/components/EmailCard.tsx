import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/shared/components/ui';

type EmailCardProps = {
  label: string;
  email: string;
  onChange: () => void;
};

export function EmailCard({ label, email, onChange }: EmailCardProps): ReactElement {
  const { t } = useTranslation(['auth']);
  return (
    <View className="flex-row items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <View className="flex-1">
        <Text variant="caption" className="text-foreground-secondary">
          {label}
        </Text>
        <Text className="font-semibold">{email}</Text>
      </View>
      <Button
        title={t('emailCard.change')}
        variant="ghost"
        accessibilityLabel={t('emailCard.changeLabel')}
        onPress={onChange}
        className="-my-1 -mr-4"
      />
    </View>
  );
}
