import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const TONE = {
  primary: { box: 'bg-primary-subtle', icon: 'primary' },
  muted: { box: 'bg-surface-muted', icon: 'foregroundSecondary' },
  destructive: { box: 'bg-surface-muted', icon: 'destructive' },
} as const;

type AuthStatusProps = {
  icon: LucideIcon;
  tone?: keyof typeof TONE;
  title: string;
  description: string;
  children?: ReactNode;
  /** Actions at the bottom of the screen. */
  footer: ReactNode;
};

/** A page that tells the user where they are in sign-up, with an icon and actions. */
export function AuthStatus({
  icon: Icon,
  tone = 'primary',
  title,
  description,
  children,
  footer,
}: AuthStatusProps): ReactElement {
  const { colors } = useTheme();

  return (
    <ScrollScreen footer={<View className="gap-3">{footer}</View>}>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        className={cn('mt-14 size-16 items-center justify-center rounded-lg', TONE[tone].box)}
      >
        <Icon size={32} color={colors[TONE[tone].icon]} />
      </View>
      <PageTitle title={title} description={description} className="my-6" />
      {children}
    </ScrollScreen>
  );
}
