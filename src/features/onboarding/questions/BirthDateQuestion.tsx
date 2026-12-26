import { type ReactElement, useRef, useState } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useFormatters } from '@/features/preferences';

import { QuestionPage } from '../components/QuestionPage';
import { Wheel } from '../components/Wheel';
import { WheelBand } from '../components/WheelBand';
import { FIRST_SHOWN_BIRTH_DATE, MAX_AGE_YEARS, MIN_AGE_YEARS } from '../constants';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  birthDateStepFormSchema,
  type BirthDateStepFormInput,
  type BirthDateStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  type BirthDate,
  countDaysInMonth,
  fromPlainDate,
  withExistingDay,
  withYearOnWheel,
} from '../services/birthDate.service';

/** Always 31, so the wheel keeps its length. It turns back from a day the month doesn't have. */
const DAYS = Array.from({ length: 31 }, (_, index) => String(index + 1));

const YEAR_COUNT = MAX_AGE_YEARS - MIN_AGE_YEARS + 1;

export function BirthDateQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const { plainDate, monthNames } = useFormatters();
  const [months] = useState(monthNames);
  const answers = useQuestionAnswers();
  const [lastYear] = useState(() => new Date().getFullYear() - MIN_AGE_YEARS);
  const form = useForm<BirthDateStepFormInput, unknown, BirthDateStepFormValues>({
    resolver: zodResolver(birthDateStepFormSchema),
    defaultValues: {
      birthDate: answers.birthDate
        ? withYearOnWheel(fromPlainDate(answers.birthDate), lastYear)
        : FIRST_SHOWN_BIRTH_DATE,
    },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'birthDate' });
  const scrollView = useRevealError(field.ref);
  const { day, month, year } = field.value;
  // The newest one first, as in the design.
  const years = Array.from({ length: YEAR_COUNT }, (_, index) => String(lastYear - index));

  // Kept out of the form, because redrawing for every item that passes makes the wheel stutter.
  const turningParts = useRef<Partial<BirthDate>>({});
  const change = (part: keyof BirthDate, value: number, isSettled: boolean) => {
    if (!isSettled) {
      turningParts.current[part] = value;
      return;
    }
    delete turningParts.current[part];
    field.onChange(withExistingDay({ ...form.getValues('birthDate'), [part]: value }));
  };

  useQuestionForm({
    form,
    field: 'birthDate',
    schema: birthDateStepFormSchema,
    toAnswers: ({ birthDate }) => ({ birthDate }),
    toLabel: ({ birthDate }) => plainDate(birthDate),
    // Takes what is in the band right now, also when a wheel still turns.
    beforeSubmit: () =>
      form.setValue('birthDate', { ...form.getValues('birthDate'), ...turningParts.current }),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.birthDate.title')}
      description={t('question.birthDate.description')}
      error={fieldState.error?.message}
      errorValues={{ years: MIN_AGE_YEARS }}
    >
      <View className="mt-8 flex-row">
        <Wheel
          label={t('question.birthDate.day')}
          items={DAYS}
          index={day - 1}
          lastIndex={countDaysInMonth({ month, year }) - 1}
          onChange={(index, isSettled) => change('day', index + 1, isSettled)}
          className="w-1/4"
          bandClassName="rounded-s-lg"
        />
        <Wheel
          label={t('question.birthDate.month')}
          items={months}
          index={month - 1}
          onChange={(index, isSettled) => change('month', index + 1, isSettled)}
          className="w-5/12"
        />
        <Wheel
          label={t('question.birthDate.year')}
          items={years}
          index={lastYear - year}
          onChange={(index, isSettled) => change('year', lastYear - index, isSettled)}
          className="w-1/3"
          bandClassName="rounded-e-lg"
        />
        <WheelBand />
      </View>
    </QuestionPage>
  );
}
