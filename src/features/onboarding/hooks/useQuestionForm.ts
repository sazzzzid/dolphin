import { useImperativeHandle } from 'react';

import { useQuestionFlow } from './useQuestionFlow';
import { useRefusal } from './useRefusal';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import type { ProfileAnswers } from '@/features/profile';

type QuestionFormOptions<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  /** The field that gets the error when the backend refuses the answer. */
  field: Path<Input>;
  schema: z.ZodType<Output, Input>;
  toAnswers: (values: Output) => ProfileAnswers;
  /** What flies into the card. Health answers are private, so they say "Saved" instead. */
  toLabel: (values: Output) => string;
  /** Off where only "Continue" may save the answer, because that is the consent. */
  savesOnBack?: boolean;
  /** Runs before the answer is checked, such as to stop a wheel that still turns. */
  beforeSubmit?: () => void;
};

/** Connects the form of a question to "Continue" and Back, which are outside of the question. */
export function useQuestionForm<Input extends FieldValues, Output>({
  form,
  field,
  schema,
  toAnswers,
  toLabel,
  savesOnBack = true,
  beforeSubmit,
}: QuestionFormOptions<Input, Output>): { submit: () => void } {
  const { controls, save, finish } = useQuestionFlow();
  const { isDirty } = form.formState;

  const readAnswers = (): ProfileAnswers | null => {
    const values = schema.safeParse(form.getValues());
    return values.success ? toAnswers(values.data) : null;
  };
  const showRefusal = useRefusal({ form, field, readAnswers });

  const submit = () => {
    beforeSubmit?.();
    void form.handleSubmit((values) => {
      const answers = toAnswers(values);
      if (!showRefusal(answers)) finish(answers, toLabel(values));
    })();
  };

  const keep = () => {
    if (!savesOnBack || !isDirty) return;
    const answers = readAnswers();
    if (answers) save(answers);
  };

  useImperativeHandle(controls, () => ({ submit, keep }));

  return { submit };
}
