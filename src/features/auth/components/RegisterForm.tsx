import type { ReactElement } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { type AppError, toAppError } from '@/core/errors';
import { FormInput } from '@/shared/components/form/FormInput';
import { useSubmitOnce } from '@/shared/hooks';

import { EMAIL_FIELD, NEW_PASSWORD_FIELD, NEXT_FIELD } from '../fields';
import { useFocusAfterFailure } from '../hooks/useFocusAfterFailure';
import { useRegister } from '../hooks/useRegister';
import {
  registerFormSchema,
  type RegisterFormInput,
  type RegisterRequest,
} from '../schemas/auth.schema';
import { isEmailTaken, toRegisterFormErrors } from '../services/authErrors.service';
import { AuthForm } from './AuthForm';

type RegisterFormProps = {
  /** The account made on this screen, when the user came back to change the email. */
  registeredEmail: string | null;
  onRegistered: (email: string) => void;
};

export function RegisterForm({ registeredEmail, onRegistered }: RegisterFormProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const { mutateAsync: registerAccount, reset: forgetRequest } = useRegister();
  const form = useForm<RegisterFormInput, unknown, RegisterRequest>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { email: registeredEmail ?? '', password: '' },
    mode: 'onTouched',
  });
  const { errors, isSubmitting } = form.formState;

  useFocusAfterFailure(form, 'email', errors.email?.type === 'server');

  const showFailure = (error: AppError) => {
    const formErrors = toRegisterFormErrors(error);
    // Nothing was wrong with what they typed when no field is to blame, so it stays.
    if (formErrors.some(({ place }) => place !== 'root')) form.resetField('password');
    formErrors.forEach(({ place, type, message }) => form.setError(place, { type, message }));
  };

  const createAccount = async (values: RegisterRequest) => {
    Keyboard.dismiss();
    try {
      const account = await registerAccount(values);
      onRegistered(account.email);
    } catch (error) {
      const appError = toAppError(error);
      // They tapped Change but kept the email, so the account they just made is still waiting.
      if (values.email === registeredEmail && isEmailTaken(appError)) {
        onRegistered(registeredEmail);
      } else {
        showFailure(appError);
      }
    } finally {
      forgetRequest();
    }
  };
  const submit = useSubmitOnce(() => form.handleSubmit(createAccount)());

  return (
    <AuthForm
      error={errors.root}
      submitTitle={t('createAccount')}
      isSubmitting={isSubmitting}
      onSubmit={submit}
      isUnderTitle
    >
      <View className="gap-4">
        <FormInput
          {...EMAIL_FIELD}
          {...NEXT_FIELD}
          label={t('field.email')}
          control={form.control}
          name="email"
          editable={!isSubmitting}
          onSubmitEditing={() => form.setFocus('password')}
        />
        <FormInput
          {...NEW_PASSWORD_FIELD}
          label={t('field.password')}
          control={form.control}
          name="password"
          editable={!isSubmitting}
          onSubmitEditing={submit}
        />
      </View>
    </AuthForm>
  );
}
