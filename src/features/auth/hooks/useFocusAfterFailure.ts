import { useEffect } from 'react';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

/** Selects the field to correct once it can be edited again. A locked field can't take focus. */
export function useFocusAfterFailure<Input extends FieldValues, Output>(
  { setFocus, formState: { isSubmitting } }: UseFormReturn<Input, unknown, Output>,
  name: Path<Input>,
  isToBlame: boolean,
): void {
  useEffect(() => {
    if (isToBlame && !isSubmitting) setFocus(name);
  }, [isToBlame, isSubmitting, name, setFocus]);
}
