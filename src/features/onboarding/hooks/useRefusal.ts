import { useEffect, useEffectEvent } from 'react';

import {
  type AnswerKey,
  isSameAnswer,
  listAnswered,
  type ProfileAnswers,
  useProfile,
} from '@/features/profile';

import { useQuestionFlow } from './useQuestionFlow';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

/** The backend's own reason is for developers, so these say what the user can do. */
const REFUSED_MESSAGE: Partial<Record<AnswerKey, string>> = {
  name: 'onboarding:error.nameInvalid',
  birthDate: 'onboarding:error.tooYoung',
};
const DEFAULT_REFUSED_MESSAGE = 'onboarding:error.refused';

type RefusalOptions<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  /** The field that gets the error. */
  field: Path<Input>;
  /** The answers as they are in the form now. `null` when the form itself finds a mistake. */
  readAnswers: () => ProfileAnswers | null;
};

/**
 * Shows an error for an answer that the backend has refused. The function that it returns does the
 * same for new answers, and says if they are the refused ones.
 */
export function useRefusal<Input extends FieldValues, Output>({
  form,
  field,
  readAnswers,
}: RefusalOptions<Input, Output>): (answers: ProfileAnswers) => boolean {
  const { isRefused } = useQuestionFlow();
  const { refused } = useProfile();

  const showError = (key: AnswerKey) => {
    const message = REFUSED_MESSAGE[key] ?? DEFAULT_REFUSED_MESSAGE;
    form.setError(field, { type: 'refused', message }, { shouldFocus: true });
  };

  const showRefusal = (answers: ProfileAnswers): boolean => {
    const keys = listAnswered(answers);
    const [key] = keys;
    const isSame = keys.every(
      (each) => refused[each] !== undefined && isSameAnswer(refused[each], answers[each]),
    );
    if (!key || !isSame) return false;
    showError(key);
    return true;
  };

  const explain = useEffectEvent(() => {
    if (!isRefused) return;
    const answers = readAnswers();
    if (!answers) {
      // Now the app sees the mistake too, such as after the clock of the phone was corrected.
      void form.trigger();
      return;
    }
    const [key] = listAnswered(answers);
    // The form may be unable to show exactly what was refused, but it still has to say so.
    if (!showRefusal(answers) && key && !form.formState.isDirty) showError(key);
  });
  useEffect(() => explain(), [refused]);

  return showRefusal;
}
