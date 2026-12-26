import type { ReactElement } from 'react';
import { Pressable, View } from 'react-native';

import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';

import { TAB_LABEL_MAX_FONT_SCALE } from '../constants';

/** Checking in needs a gym, and nobody can have one yet. So this opens the page to join one. */
export function CheckInButton(): ReactElement {
  const { colors } = useTheme();
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Check-in"
      accessibilityHint="Opens “Join your gym”"
      onPress={() => router.navigate('/join-gym')}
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
        Check-in
      </Text>
    </Pressable>
  );
}
