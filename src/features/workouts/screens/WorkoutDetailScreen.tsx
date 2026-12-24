import type { ReactElement } from 'react';

import { Screen } from '@/shared/components/layout/Screen';

type WorkoutDetailScreenProps = {
  workoutId: string;
};

export function WorkoutDetailScreen({ workoutId }: WorkoutDetailScreenProps): ReactElement {
  return <Screen accessibilityLabel={`Workout ${workoutId}`} />;
}
