import type { ReactElement } from 'react';
import { View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import type { IconMove } from '../iconMoves';
import type { TextKey } from '../types/text.types';
import { OptionCard } from './OptionCard';

export type Option = {
  titleKey: TextKey;
  descriptionKey?: TextKey;
  icon?: LucideIcon;
  /** How the icon moves when it is picked. */
  move?: IconMove;
};

type OptionListProps<Answer extends string> = {
  answers: readonly Answer[];
  options: Record<Answer, Option>;
  value: Answer | null;
  onChange: (answer: Answer) => void;
};

/** Answers of which one can be picked. */
export function OptionList<Answer extends string>({
  answers,
  options,
  value,
  onChange,
}: OptionListProps<Answer>): ReactElement {
  return (
    <View accessibilityRole="radiogroup" className="gap-2.5">
      {answers.map((answer) => (
        <OptionCard
          key={answer}
          {...options[answer]}
          isSelected={value === answer}
          onPress={() => onChange(answer)}
        />
      ))}
    </View>
  );
}
