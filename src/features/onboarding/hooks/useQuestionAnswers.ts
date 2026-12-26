import { type ProfileAnswers, useProfile } from '@/features/profile';

/** What a question starts with. An answer that was refused shows up again, so it can be corrected. */
export function useQuestionAnswers(): ProfileAnswers {
  const { answers, refused } = useProfile();

  return { ...answers, ...refused };
}
