import { countProgress } from '../services/steps.service';
import { useProfileAnswers } from './useProfileAnswers';

/** Whose membership card it is, and how far profile setup is. */
export function useCardHolder(): { name: string | null; doneCount: number; stepCount: number } {
  const { answers } = useProfileAnswers();

  return { name: answers.name ?? null, ...countProgress(answers) };
}
