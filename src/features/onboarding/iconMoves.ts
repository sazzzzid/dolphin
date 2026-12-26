import type { CSSAnimationProperties } from 'react-native-reanimated';

type Pose = { scaleX?: number; scaleY?: number; y?: number; rotate?: number; skew?: number };

/** Every pose has the same parts, because Reanimated can only move between equal lists. */
const pose = ({ scaleX = 1, scaleY = 1, y = 0, rotate = 0, skew = 0 }: Pose = {}) => ({
  transform: [
    { translateY: y },
    { scaleX },
    { scaleY },
    { rotate: `${rotate}deg` },
    { skewX: `${skew}deg` },
  ],
});
const grown = (scale: number, rotate = 0) => pose({ scaleX: scale, scaleY: scale, rotate });

const move = (
  animationName: Record<string, ReturnType<typeof pose>>,
  animationDuration: CSSAnimationProperties['animationDuration'] = '900ms',
): CSSAnimationProperties => ({
  animationName: { '0%': pose(), '100%': pose(), ...animationName },
  animationDuration,
});

/** The short movement of an icon when its answer is picked. */
export const ICON_MOVES = {
  flicker: move({
    '20%': pose({ scaleY: 1.3, skew: -9 }),
    '40%': pose({ scaleY: 0.92, skew: 9 }),
    '60%': pose({ scaleY: 1.22, skew: -6 }),
    '80%': pose({ skew: 4 }),
  }),
  lift: move({ '25%': pose({ y: 5 }), '55%': pose({ y: -9 }), '70%': pose({ y: -9 }) }),
  flex: move({ '25%': grown(1.35, -10), '45%': pose(), '70%': grown(1.35, -10) }),
  beat: move({ '15%': grown(1.3), '30%': pose(), '45%': grown(1.3), '60%': pose() }),
  swing: move({ '50%': grown(1.2, 16), '75%': pose({ rotate: -12 }) }, '800ms'),
} as const;

export type IconMove = keyof typeof ICON_MOVES;
