import type { ReactElement } from 'react';
import { Pressable, type PressableProps } from 'react-native';

import { useFocusRing } from '@/shared/hooks';
import { type ThemeColors, useTheme, useTypeface } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { Spinner } from './Spinner';
import { Text } from './Text';

const BUTTON_VARIANT = {
  primary: {
    box: 'bg-primary',
    title: 'text-primary-foreground',
    spinner: 'primaryForeground',
  },
  secondary: {
    box: 'border border-border-strong',
    title: 'text-foreground',
    spinner: 'foreground',
  },
  destructive: {
    box: 'bg-destructive',
    title: 'text-foreground-inverse',
    spinner: 'foregroundInverse',
  },
  ghost: { box: '', title: 'text-primary', spinner: 'primary' },
  link: { box: '', title: 'text-primary underline', spinner: 'primary' },
} as const satisfies Record<string, { box: string; title: string; spinner: keyof ThemeColors }>;

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: keyof typeof BUTTON_VARIANT;
  /** Shows a spinner and blocks presses, but keeps the button's normal colours. */
  isLoading?: boolean;
  className?: string;
};

export function Button({
  title,
  variant = 'primary',
  isLoading = false,
  disabled,
  className,
  ...rest
}: ButtonProps): ReactElement {
  const { colors } = useTheme();
  const focusRing = useFocusRing();
  const style = BUTTON_VARIANT[variant];
  const isTextOnly = variant === 'ghost' || variant === 'link';
  const isTall = useTypeface() === 'brand' && !isTextOnly;
  const isDisabled = Boolean(disabled) && !isLoading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: isLoading, disabled: isLoading || isDisabled }}
      disabled={isLoading || isDisabled}
      {...focusRing}
      className={cn(
        'min-h-12 flex-row items-center justify-center gap-2 rounded-md px-4 py-3 active:opacity-pressed',
        isTall && 'min-h-14',
        style.box,
        isDisabled && 'border-0 bg-surface-muted',
        className,
      )}
      {...rest}
    >
      {isLoading ? <Spinner color={colors[style.spinner]} /> : null}
      <Text
        variant={isTextOnly ? 'label' : 'button'}
        className={cn('text-center', style.title, isDisabled && 'text-foreground-secondary')}
      >
        {title}
      </Text>
    </Pressable>
  );
}
