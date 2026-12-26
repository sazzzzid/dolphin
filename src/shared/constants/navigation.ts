/**
 * For stacks whose pages slide in from the right. Android's own animation makes both pages
 * see-through, so their texts overlap for a moment. iOS always uses its own slide.
 */
export const SLIDING_PAGES = { headerShown: false, animation: 'ios_from_right' } as const;
export const STILL_PAGES = { headerShown: false, animation: 'none' } as const;
