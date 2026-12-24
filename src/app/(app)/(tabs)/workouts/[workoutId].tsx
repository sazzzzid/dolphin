import type { ReactElement } from 'react';
import { Unmatched, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';

import { WorkoutDetailScreen } from '@/features/workouts';

const paramsSchema = z.object({
  workoutId: z.string().trim().min(1),
});

export default function WorkoutDetailRoute(): ReactElement {
  const parsed = paramsSchema.safeParse(useLocalSearchParams());

  if (!parsed.success) {
    return <Unmatched />;
  }

  return <WorkoutDetailScreen workoutId={parsed.data.workoutId} />;
}
