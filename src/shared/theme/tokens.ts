export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  /** The membership card, and the Check-in button that belongs to it. */
  card: 18,
  xl: 24,
} as const;

export const opacity = {
  disabled: 0.4,
  pressed: 0.7,
  scrim: 0.6,
} as const;

/** In milliseconds. `gentle` and `long` are for things that travel over the screen. */
export const motion = {
  fast: 150,
  base: 250,
  slow: 400,
  gentle: 700,
  long: 1000,
} as const;

export const shadows = {
  card: '0 2px 8px rgb(0 0 0 / 0.12)',
  sheet: '0 -4px 16px rgb(0 0 0 / 0.18)',
} as const;

export const aspectRatios = {
  banner: '16 / 9',
  card: '4 / 3',
  avatar: '1 / 1',
} as const;

export const zIndices = {
  dropdown: 20,
  drawer: 30,
  overlay: 40,
  modal: 50,
  toast: 60,
} as const;
