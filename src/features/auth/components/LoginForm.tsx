import type { ReactElement } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { setSignInEmail, useSessionStore } from '@/core/auth';
import { type AppError, toAppError } from '@/core/errors';
import { FormInput } from '@/shared/components/form/FormInput';
import { Button } from '@/shared/components/ui';
import { useSubmitOnce } from '@/shared/hooks';

import { AUTH_ERRORS } from '../constants';
import { CURRENT_PASSWORD_FIELD, EMAIL_FIELD, NEXT_FIELD } from '../fields';
import { useCountdown } from '../hooks/useCountdown';
import { useFocusAfterFailure } from '../hooks/useFocusAfterFailure';
import { useLogin } from '../hooks/useLogin';
import { loginFormSchema, type LoginFormInput, type LoginFormValues } from '../schemas/auth.schema';
import {
  isWrongLogin,
  type LoginBlock,
  toFormError,
  toLoginBlock,
} from '../services/authErrors.service';
import { formatCountdown } from '../services/countdown.service';
import { AuthForm } from './AuthForm';

type LoginFormProps = {
  defaultEmail: string;
  /** Why the user has to sign in again. A failed attempt replaces it. */
  notice: string | null;
  onBlocked: (block: LoginBlock, email: string) => void;
};

export function LoginForm({ defaultEmail, notice, onBlocked }: LoginFormProps): ReactElement {
  const { t } = useTranslation(['auth', 'common']);
  const { mutateAsync: login, reset: forgetRequest } = useLogin();
  const { secondsLeft, start: startLockout } = useCountdown();
  const form = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: defaultEmail, password: '' },
    mode: 'onTouched',
  });
  const { errors } = form.formState;
  // Stays busy after signing in, so the form doesn't wake up for a moment before the page changes.
  const isSignedIn = useSessionStore((session) => session.status === 'signedIn');
  const isSubmitting = form.formState.isSubmitting || isSignedIn;
  const isLockedOut = secondsLeft > 0;
  // This message is about the timer, so it goes when the timer ends.
  const isLockoutOver = errors.root?.type === 'lockout' && !isLockedOut;

  useFocusAfterFailure(form, 'password', errors.root?.type === 'invalidLogin');

  const showFailure = (error: AppError) => {
    const { retryAfterSec } = error.options;
    if (isWrongLogin(error)) {
      // The only failure that clears it. After any other one, what they typed may still be right.
      form.resetField('password');
      // Never says which of the two was wrong, or whether the account exists.
      form.setError('root', { type: 'invalidLogin', message: AUTH_ERRORS.invalidLogin });
    } else if (retryAfterSec) {
      // Too many tries from one network has a known end. Too many for one account doesn't.
      startLockout(retryAfterSec);
      form.setError('root', { type: 'lockout', message: AUTH_ERRORS.lockedOut });
    } else {
      const { type, message } = toFormError(error, AUTH_ERRORS.rateLimited);
      form.setError('root', { type, message });
    }
  };

  const signIn = async (values: LoginFormValues) => {
    Keyboard.dismiss();
    try {
      await login(values);
    } catch (error) {
      const appError = toAppError(error);
      const block = toLoginBlock(appError);
      if (block) {
        onBlocked(block, values.email);
      } else {
        showFailure(appError);
      }
    } finally {
      forgetRequest();
    }
  };
  const submit = useSubmitOnce(() => form.handleSubmit(signIn)());

  const openForgotPassword = () => {
    setSignInEmail(form.getValues('email').trim());
    router.navigate('/forgot-password');
  };

  return (
    <AuthForm
      error={isLockoutOver ? undefined : errors.root}
      notice={errors.root ? null : notice}
      submitTitle={
        isLockedOut ? t('common:tryAgainIn', { time: formatCountdown(secondsLeft) }) : t('signIn')
      }
      isSubmitting={isSubmitting}
      isSubmitDisabled={isLockedOut}
      onSubmit={submit}
    >
      <View>
        <View className="gap-4">
          <FormInput
            {...EMAIL_FIELD}
            {...NEXT_FIELD}
            label={t('field.email')}
            control={form.control}
            name="email"
            textContentType="username"
            editable={!isSubmitting}
            onSubmitEditing={() => form.setFocus('password')}
          />
          <FormInput
            {...CURRENT_PASSWORD_FIELD}
            label={t('field.password')}
            control={form.control}
            name="password"
            autoFocus={defaultEmail !== ''}
            editable={!isSubmitting}
            onSubmitEditing={isLockedOut ? undefined : submit}
          />
        </View>
        <Button
          title={t('login.forgotPassword')}
          variant="ghost"
          accessibilityRole="link"
          onPress={openForgotPassword}
          className="-mb-4 self-start px-0"
        />
      </View>
    </AuthForm>
  );
}
