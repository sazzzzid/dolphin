import { type ReactElement, useState } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { Bell, Flame, UserRound } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/shared/components/ui';
import { useAppActive, useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { useFirstName } from '@/features/onboarding';
import { useFormatters } from '@/features/preferences';

/** Nothing counts training days yet, so everyone is at the start. */
const STREAK_DAYS = 0;

/** The top of every tab. */
export function AppHeader(): ReactElement {
  const { t } = useTranslation(['home']);
  const format = useFormatters();
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const firstName = useFirstName();
  const profileFocusRing = useFocusRing();
  const [today, setToday] = useState(() => new Date());

  // The app can stay open overnight.
  useAppActive(() => setToday(new Date()));

  return (
    // Not `SafeAreaView`: its space is added a few frames late, and the page under it would jump.
    <View style={{ paddingTop: top }} className="bg-background">
      <View className="min-h-16 flex-row items-center px-4 py-2">
        <View className="flex-1 pe-2">
          <Text variant="bodySm" className="text-foreground-secondary">
            {format.dayAndDate(today)}
          </Text>
          <Text accessibilityRole="header" className="font-semibold">
            {firstName ? t('header.greetingWithName', { name: firstName }) : t('header.greeting')}
          </Text>
        </View>
        <View
          accessible
          accessibilityLabel={t('header.streak', { count: STREAK_DAYS })}
          className="min-h-9 flex-row items-center gap-1.5 rounded-full border border-border-strong bg-surface-elevated px-3"
        >
          <Flame size={20} color={colors.primary} />
          <Text className="font-semibold">{STREAK_DAYS}</Text>
        </View>
        {/* Not a button until there are notifications to open. */}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('header.noNotifications')}
          className="size-12 items-center justify-center"
        >
          <Bell size={24} color={colors.foreground} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('header.account')}
          onPress={() => router.navigate('/account')}
          {...profileFocusRing}
          className="-me-1.5 size-12 items-center justify-center rounded-full active:opacity-pressed"
        >
          <View className="size-9 items-center justify-center rounded-full border border-border-strong bg-surface-elevated">
            {firstName ? (
              <Text allowFontScaling={false} className="font-semibold">
                {firstName[0]?.toUpperCase()}
              </Text>
            ) : (
              <UserRound size={20} color={colors.foreground} />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}
