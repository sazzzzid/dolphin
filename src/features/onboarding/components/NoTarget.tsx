import { type ReactElement, useImperativeHandle } from 'react';

import { useTranslation } from 'react-i18next';

import { MAX_WEIGHT_KG, MIN_WEIGHT_KG } from '../constants';
import { useQuestionFlow } from '../hooks/useQuestionFlow';
import { Note } from './Note';
import { QuestionPage } from './QuestionPage';

import type { ProfileAnswers } from '@/features/profile';

type NoTargetProps = { goal: ProfileAnswers['goal'] };

/** At the lowest or the highest weight there is no target left for the goal, only another goal. */
export function NoTarget({ goal }: NoTargetProps): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const { controls, edit } = useQuestionFlow();

  useImperativeHandle(controls, () => ({ submit: () => edit('goal'), keep: () => {} }));

  return (
    <QuestionPage title={t('question.target.title')}>
      <Note
        text={
          goal === 'loseFat'
            ? t('question.target.noLower', { weight: MIN_WEIGHT_KG })
            : t('question.target.noHigher', { weight: MAX_WEIGHT_KG })
        }
      />
    </QuestionPage>
  );
}
