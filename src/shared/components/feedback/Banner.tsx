import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CircleAlert, CircleCheck, Info, WifiOff } from 'lucide-react-native';

import { Text } from '@/shared/components/ui';
import { useAnnounce } from '@/shared/hooks';
import { useTheme } from '@/shared/theme';

const BANNER_VARIANT = {
  error: { Icon: CircleAlert, color: 'destructive' },
  offline: { Icon: WifiOff, color: 'warning' },
  info: { Icon: Info, color: 'info' },
  success: { Icon: CircleCheck, color: 'success' },
} as const;

type BannerProps = {
  variant: keyof typeof BANNER_VARIANT;
  message: string;
};

/** A message about the whole screen. It reads itself out when it appears or changes. */
export function Banner({ variant, message }: BannerProps): ReactElement {
  const { colors } = useTheme();
  const { Icon, color } = BANNER_VARIANT[variant];

  useAnnounce(message);

  return (
    <View
      accessible
      accessibilityRole={variant === 'error' || variant === 'offline' ? 'alert' : undefined}
      className="flex-row gap-3 rounded-md border border-border-strong bg-surface-elevated px-4 py-3"
    >
      <Icon size={20} color={colors[color]} />
      <Text variant="bodySm" className="flex-1">
        {message}
      </Text>
    </View>
  );
}
