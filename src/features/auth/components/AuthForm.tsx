import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { BannerSlot } from '@/shared/components/feedback/BannerSlot';
import { Button } from '@/shared/components/ui';
import { useErrorText } from '@/shared/hooks';
import { cn } from '@/shared/utils/cn';

type AuthFormProps = {
  /**
   * React Hook Form's `errors.root`: a problem that no single field is to blame for. Its message is
   * a translation key.
   */
  error: { type?: string | number; message?: string } | undefined;
  /** Something to know before filling in the form. An error takes its place. */
  notice?: string | null;
  submitTitle: string;
  isSubmitting: boolean;
  isSubmitDisabled?: boolean;
  onSubmit: () => void;
  /** Adds the space that belongs under a page title. The error message needs less. */
  isUnderTitle?: boolean;
  children: ReactNode;
};

/** The frame of every form here: the problem on top, then the fields, then the main button. */
export function AuthForm({
  error,
  notice,
  submitTitle,
  isSubmitting,
  isSubmitDisabled = false,
  onSubmit,
  isUnderTitle = false,
  children,
}: AuthFormProps): ReactElement {
  const { t } = useTranslation(['common']);
  const toErrorText = useErrorText();
  const isOffline = error?.type === 'offline';
  const message = toErrorText(error?.message);

  const getBanner = () => {
    if (message) {
      return { variant: isOffline ? 'offline' : 'error', message } as const;
    }
    return notice ? ({ variant: 'info', message: notice } as const) : null;
  };

  return (
    <View>
      <BannerSlot banner={getBanner()} className={isUnderTitle ? 'pb-4' : 'pb-6'} />
      <View className={cn('gap-6', isUnderTitle && 'pt-2')}>
        {children}
        <Button
          title={isOffline ? t('tryAgain') : submitTitle}
          isLoading={isSubmitting}
          disabled={isSubmitDisabled}
          onPress={onSubmit}
        />
      </View>
    </View>
  );
}
