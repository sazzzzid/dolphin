import { Easing, Keyframe } from 'react-native-reanimated';

/** Starts fast and lands softly. For things that arrive. */
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);

/** What `Animated.View` takes as `entering`. */
type Entrance = ReturnType<InstanceType<typeof Keyframe>['duration']>;

const PAGE_OUT_MS = 220;
const BLOCK_IN_MS = 480;
const BLOCK_STEP_MS = 60;
const FIRST_BLOCK_DELAY_MS = 70;

/** The old page of a flow slides away to the left. */
export const PAGE_EXIT = new Keyframe({
  0: { opacity: 1, transform: [{ translateX: 0 }] },
  100: { opacity: 0, transform: [{ translateX: -70 }], easing: EASE_OUT },
}).duration(PAGE_OUT_MS);

/** The parts of the new page slide in from the right, one shortly after the other. */
export const createBlockEntrance = (order: number): Entrance =>
  new Keyframe({
    0: { opacity: 0, transform: [{ translateX: 90 }] },
    100: { opacity: 1, transform: [{ translateX: 0 }], easing: EASE_OUT },
  })
    .duration(BLOCK_IN_MS)
    .delay(FIRST_BLOCK_DELAY_MS + order * BLOCK_STEP_MS);
