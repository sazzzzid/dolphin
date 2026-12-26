import { type ReactElement, useState } from 'react';
import { TextInput, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { useErrorText } from '@/shared/hooks';
import { motion, useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { NAME_MAX_LENGTH } from '../constants';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { nameStepFormSchema, type NameStepFormInput } from '../schemas/profileSetup.schema';
import { getFirstName } from '../services/name.service';
import { QuestionPage } from '../components/QuestionPage';

const at = (translateX: number) => ({ transform: [{ translateX }] });
const SHAKE: CSSAnimationProperties = {
  animationName: {
    '0%': at(0),
    '20%': at(-9),
    '40%': at(8),
    '60%': at(-6),
    '80%': at(4),
    '100%': at(0),
  },
  animationDuration: motion.slow,
};

const ERROR_VALUES = { max: NAME_MAX_LENGTH };

type NameQuestionProps = {
  /** The name in the gym's record. `null` when there is no record, such as after skipping. */
  gymRecordName: string | null;
};

export function NameQuestion({ gymRecordName }: NameQuestionProps): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const toErrorText = useErrorText();
  const { colors, colorScheme } = useTheme();
  const isMotionReduced = useReducedMotion();
  const answers = useQuestionAnswers();
  const [isFocused, setIsFocused] = useState(false);
  const form = useForm<NameStepFormInput>({
    resolver: zodResolver(nameStepFormSchema),
    defaultValues: { name: answers.name ?? gymRecordName ?? '' },
  });
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control: form.control, name: 'name' });
  const { submit } = useQuestionForm({
    form,
    field: 'name',
    schema: nameStepFormSchema,
    toAnswers: ({ name }) => ({ name }),
    toLabel: ({ name }) => getFirstName(name) ?? name,
  });
  const error = fieldState.error?.message;

  return (
    <QuestionPage
      title={t('question.name.title')}
      description={gymRecordName ? t('question.name.fromGym') : undefined}
      error={error}
      errorValues={ERROR_VALUES}
    >
      <Animated.View
        // Every failed try counts up, and shakes again.
        key={error ? form.formState.submitCount : 'fine'}
        style={error && !isMotionReduced ? SHAKE : undefined}
      >
        <View
          className={cn(
            'border-b-2 border-border-strong',
            isFocused && 'border-primary',
            error && 'border-destructive',
          )}
        >
          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              onBlur();
            }}
            onSubmitEditing={submit}
            accessibilityLabel={t('question.name.label')}
            accessibilityHint={toErrorText(error, ERROR_VALUES)}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="name"
            textContentType="name"
            returnKeyType="done"
            keyboardAppearance={colorScheme}
            selectionColor={colors.primary}
            className="min-h-16 p-0 font-heading text-heading-lg font-bold text-foreground"
          />
        </View>
      </Animated.View>
    </QuestionPage>
  );
}
