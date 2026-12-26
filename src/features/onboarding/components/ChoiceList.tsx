import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import type { TextKey } from '../types/text.types';
import { ChoiceChip } from './ChoiceChip';

type ChoiceListProps<Answer extends string> = {
  answers: readonly Answer[];
  titleKeys: Record<Answer, TextKey>;
  value: readonly Answer[];
  onToggle: (answer: Answer) => void;
};

/** Answers of which any number can be picked. */
export function ChoiceList<Answer extends string>({
  answers,
  titleKeys,
  value,
  onToggle,
}: ChoiceListProps<Answer>): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const getTitleKey = (answer: Answer): TextKey => titleKeys[answer];

  return (
    <View className="flex-row flex-wrap gap-2.5">
      {answers.map((answer) => (
        <ChoiceChip
          key={answer}
          title={t(getTitleKey(answer))}
          isSelected={value.includes(answer)}
          onPress={() => onToggle(answer)}
        />
      ))}
    </View>
  );
}
