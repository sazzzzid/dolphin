import { countProgress, useProfile } from '@/features/profile';

/** Whose membership card it is, and how far profile setup is. */
export function useCardHolder(): { name: string | null; doneCount: number; stepCount: number } {
  const { answers } = useProfile();

  return { name: answers.name ?? null, ...countProgress(answers) };
}
