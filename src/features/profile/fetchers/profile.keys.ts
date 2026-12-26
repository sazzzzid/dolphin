export const profileKeys = {
  /** By user, so the profile of one can never show up for another. */
  mine: (userId: string | null) => ['profile', userId] as const,
};
