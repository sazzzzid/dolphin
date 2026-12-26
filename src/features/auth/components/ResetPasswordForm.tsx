import { type ReactElement, useRef } from 'react';
import { Keyboard } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { type AppError, toAppError } from '@/core/errors';
import { Banner } from '@/shared/components/feedback/Banner';
import { FormInput } from '@/shared/components/form/FormInput';
import { useSubmitOnce } from '@/shared/hooks';

import { AUTH_ERRORS } from '../constants';
import { NEW_PASSWORD_FIELD } from '../fields';
import { useFocusAfterFailure } from '../hooks/useFocusAfterFailure';
import { useResetPassword } from '../hooks/useResetPassword';
import { resetPasswordFormSchema, type ResetPasswordFormInput } from '../schemas/auth.schema';
import {
  isReplyLost,
  type ResetFailure,
  toFormError,
  toResetFailure,
} from '../services/authErrors.service';
import { AuthForm } from './AuthForm';

/** How it ended, when there is nothing left to do in this form. */
export type ResetResult = 'saved' | Exclude<ResetFailure, 'invalidPassword' | 'retry'>;

type ResetPasswordFormProps = {
  token: string;
  onFinished: (result: ResetResult) => void;
};

export function ResetPasswordForm({ token, onFinished }: ResetPasswordFormProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const { mutateAsync: savePassword, reset: forgetRequest } = useResetPassword();
  const wasReplyLost = useRef(false);
  const form = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: '' },
    // Says nothing about the length until the user taps Save.
    mode: 'onSubmit',
  });
  const { errors, isSubmitting } = form.formState;

  useFocusAfterFailure(form, 'newPassword', errors.newPassword?.type === 'server');

  const showFailure = (error: AppError) => {
    const failure = toResetFailure(error, wasReplyLost.current);
    wasReplyLost.current ||= isReplyLost(error);

    if (failure === 'invalidPassword') {
      form.resetField('newPassword');
      form.setError('newPassword', { type: 'server', message: AUTH_ERRORS.passwordLength });
    } else if (failure === 'retry') {
      const { type, message } = toFormError(error, AUTH_ERRORS.rateLimited);
      form.setError('root', { type, message });
    } else {
      onFinished(failure);
    }
  };

  const save = async ({ newPassword }: ResetPasswordFormInput) => {
    Keyboard.dismiss();
    try {
      await savePassword({ token, newPassword });
      onFinished('saved');
    } catch (error) {
      showFailure(toAppError(error));
    } finally {
      forgetRequest();
    }
  };
  const submit = useSubmitOnce(() => form.handleSubmit(save)());

  return (
    <AuthForm
      error={errors.root}
      submitTitle={t('resetPassword.save')}
      isSubmitting={isSubmitting}
      onSubmit={submit}
      isUnderTitle
    >
      <FormInput
        {...NEW_PASSWORD_FIELD}
        control={form.control}
        name="newPassword"
        label={t('field.newPassword')}
        startsRevealed
        editable={!isSubmitting}
        onSubmitEditing={submit}
      />
      <Banner variant="info" message={t('resetPassword.signOutNotice')} />
    </AuthForm>
  );
}
