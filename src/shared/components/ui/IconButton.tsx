import type { ReactElement } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

type IconButtonProps = Omit<PressableProps, 'children'> & {
  icon: LucideIcon;
  accessibilityLabel: string;
  className?: string;
};

export function IconButton({ icon: Icon, className, ...rest }: IconButtonProps): ReactElement {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      className={cn('size-12 items-center justify-center active:opacity-pressed', className)}
      {...rest}
    >
      <Icon size={24} color={colors.foreground} />
    </Pressable>
  );
}
