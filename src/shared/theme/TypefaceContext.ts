import { createContext, useContext } from 'react';

/**
 * `brand` is Barlow Condensed and Inter, with the larger buttons that go with them. `system` is the
 * phone's own font, which sign in and sign up still use.
 */
export type Typeface = 'system' | 'brand';

export const TypefaceContext = createContext<Typeface>('system');

export function useTypeface(): Typeface {
  return useContext(TypefaceContext);
}
