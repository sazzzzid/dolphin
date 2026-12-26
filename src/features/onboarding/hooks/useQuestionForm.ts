import { useImperativeHandle } from 'react';

import type { FieldValues, UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';

import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { useQuestionFlow } from './useQuestionFlow';

type QuestionFormOptions<Input extends FieldValues, Output> = {
  form: UseFormReturn<Input, unknown, Output>;
  schema: z.ZodType<Output, Input>;
  toAnswers: (values: Output) => ProfileAnswers;
  /** What flies into the card. Health answers are private, so they say "Saved" instead. */
  toLabel: (values: Output) => string;
  /** Runs before the answer is checked, such as to stop a wheel that still turns. */
  beforeSubmit?: () => void;
};

/** Connects the form of a question to "Continue" and Back, which are outside of the question. */
export function useQuestionForm<Input extends FieldValues, Output>({
  form,
  schema,
  toAnswers,
  toLabel,
  beforeSubmit,
}: QuestionFormOptions<Input, Output>): { submit: () => void } {
  const { controls, save, finish } = useQuestionFlow();
  const { isDirty } = form.formState;

  const submit = () => {
    beforeSubmit?.();
    void form.handleSubmit((values) => finish(toAnswers(values), toLabel(values)))();
  };

  const keep = () => {
    const values = schema.safeParse(form.getValues());
    if (isDirty && values.success) save(toAnswers(values.data));
  };

  useImperativeHandle(controls, () => ({ submit, keep }));

  return { submit };
}
