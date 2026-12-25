import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import { Banner } from '@/shared/components/feedback/Banner';
import { Button } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type AuthFormProps = {
  /** React Hook Form's `errors.root`: a problem that no single field is to blame for. */
  error: { type?: string | number; message?: string } | undefined;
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
  submitTitle,
  isSubmitting,
  isSubmitDisabled = false,
  onSubmit,
  isUnderTitle = false,
  children,
}: AuthFormProps): ReactElement {
  const isOffline = error?.type === 'offline';

  return (
    <View className={cn('gap-6', isUnderTitle && !error && 'pt-2')}>
      {error?.message ? (
        <Banner variant={isOffline ? 'offline' : 'error'} message={error.message} />
      ) : null}
      {children}
      <Button
        title={isOffline ? 'Try again' : submitTitle}
        isLoading={isSubmitting}
        disabled={isSubmitDisabled}
        onPress={onSubmit}
      />
    </View>
  );
}
