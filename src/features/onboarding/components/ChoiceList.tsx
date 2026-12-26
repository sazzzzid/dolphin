import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ChoiceChip } from './ChoiceChip';

type ChoiceListProps<Answer extends string> = {
  answers: readonly Answer[];
  titles: Record<Answer, string>;
  value: readonly Answer[];
  onToggle: (answer: Answer) => void;
};

/** Answers of which any number can be picked. */
export function ChoiceList<Answer extends string>({
  answers,
  titles,
  value,
  onToggle,
}: ChoiceListProps<Answer>): ReactElement {
  return (
    <View className="flex-row flex-wrap gap-2.5">
      {answers.map((answer) => (
        <ChoiceChip
          key={answer}
          title={titles[answer]}
          isSelected={value.includes(answer)}
          onPress={() => onToggle(answer)}
        />
      ))}
    </View>
  );
}
