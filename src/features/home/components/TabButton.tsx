import type { ReactElement } from 'react';
import { Pressable } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { TAB_LABEL_MAX_FONT_SCALE } from '../constants';

type TabButtonProps = {
  icon: LucideIcon;
  title: string;
  isSelected: boolean;
  onPress: () => void;
};

export function TabButton({
  icon: Icon,
  title,
  isSelected,
  onPress,
}: TabButtonProps): ReactElement {
  const { colors } = useTheme();
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={title}
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      {...focusRing}
      className="min-h-14 flex-1 items-center gap-1 rounded-md pt-2.5 active:opacity-pressed"
    >
      <Icon size={24} color={isSelected ? colors.primary : colors.foregroundSecondary} />
      <Text
        variant="caption"
        numberOfLines={1}
        maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
        className={cn('font-semibold text-foreground-secondary', isSelected && 'text-primary')}
      >
        {title}
      </Text>
    </Pressable>
  );
}
