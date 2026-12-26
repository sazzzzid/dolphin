import type { ReactElement } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { useFocusRing } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

type IconButtonProps = Omit<PressableProps, 'children'> & {
  icon: LucideIcon;
  accessibilityLabel: string;
  className?: string;
};

export function IconButton({ icon: Icon, className, ...rest }: IconButtonProps): ReactElement {
  const { colors } = useTheme();
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        'size-12 items-center justify-center rounded-md active:opacity-pressed',
        className,
      )}
      {...focusRing}
      {...rest}
    >
      <Icon size={24} color={colors.foreground} />
    </Pressable>
  );
}
