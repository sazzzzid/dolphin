import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { useIsGymMember } from '@/features/gym';

import { TAB_LABEL_MAX_FONT_SCALE } from '../constants';

import type { ReactElement } from 'react';

/** Opens the page to join a gym. Checking in isn't built yet, so members only get to Home. */
export function CheckInButton(): ReactElement {
  const { t } = useTranslation(['home']);
  const { colors } = useTheme();
  const focusRing = useFocusRing();
  const isMember = useIsGymMember();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('checkIn.title')}
      accessibilityHint={isMember ? t('checkIn.memberHint') : t('checkIn.guestHint')}
      onPress={() => router.navigate(isMember ? '/home' : '/join-gym')}
      {...focusRing}
      className="w-1/5 items-center gap-1 rounded-card active:opacity-pressed"
    >
      <View className="size-16 items-center justify-center rounded-card bg-primary">
        <QrCode size={32} color={colors.primaryForeground} />
      </View>
      <Text
        variant="caption"
        numberOfLines={1}
        maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
        className="font-semibold"
      >
        {t('checkIn.title')}
      </Text>
    </Pressable>
  );
}
