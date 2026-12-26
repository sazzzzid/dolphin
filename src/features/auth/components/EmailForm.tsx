import type { ReactElement } from 'react';
import { Keyboard } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { toAppError } from '@/core/errors';
import { FormInput } from '@/shared/components/form/FormInput';
import { useSubmitOnce } from '@/shared/hooks';

import { EMAIL_FIELD } from '../fields';
import { useFocusAfterFailure } from '../hooks/useFocusAfterFailure';
import type { LinkRequest } from '../hooks/useResendLink';
import { emailFormSchema, type EmailFormInput, type EmailRequest } from '../schemas/auth.schema';
import { toEmailFormError } from '../services/authErrors.service';
import { AuthForm } from './AuthForm';

type EmailFormProps = {
  defaultEmail: string;
  submitTitle: string;
  request: LinkRequest;
  isUnderTitle?: boolean;
  onSent: (email: string) => void;
};

/** Asks for an email address and sends a link to it. */
export function EmailForm({
  defaultEmail,
  submitTitle,
  request,
  isUnderTitle,
  onSent,
}: EmailFormProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const form = useForm<EmailFormInput, unknown, EmailRequest>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: { email: defaultEmail },
    mode: 'onTouched',
  });
  const { errors, isSubmitting } = form.formState;

  useFocusAfterFailure(form, 'email', errors.email?.type === 'server');

  const sendLink = async (values: EmailRequest) => {
    Keyboard.dismiss();
    try {
      await request.mutateAsync(values);
      // The next step shows this request's state, and there it means "a new link was sent".
      request.reset();
      onSent(values.email);
    } catch (error) {
      const { place, type, message } = toEmailFormError(toAppError(error));
      form.setError(place, { type, message });
    }
  };
  const submit = useSubmitOnce(() => form.handleSubmit(sendLink)());

  return (
    <AuthForm
      error={errors.root}
      submitTitle={submitTitle}
      isSubmitting={isSubmitting}
      onSubmit={submit}
      isUnderTitle={isUnderTitle}
    >
      <FormInput
        {...EMAIL_FIELD}
        label={t('field.email')}
        control={form.control}
        name="email"
        editable={!isSubmitting}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
    </AuthForm>
  );
}
