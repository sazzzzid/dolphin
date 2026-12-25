import { useRef } from 'react';

/**
 * Ignores every call until the first one is done, so a fast double tap sends one request. A disabled
 * button is not enough: the second tap can land before it has re-rendered.
 */
export function useSubmitOnce(submit: () => Promise<void>): () => void {
  const isSubmitting = useRef(false);

  const submitOnce = async () => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;
    try {
      await submit();
    } finally {
      isSubmitting.current = false;
    }
  };

  return () => void submitOnce();
}
