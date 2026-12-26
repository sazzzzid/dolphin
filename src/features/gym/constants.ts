export const CODE_LENGTH = 4;
export const MEMBER_CODE_PREFIX = 'MEM-';

/** The card is always drawn at this size, and then scaled as a whole. */
export const CARD_WIDTH = 329;
export const CARD_HEIGHT = 207;

/** The card looks the same in every theme, like a real one. */
export const CARD_COLORS = {
  background: 'linear-gradient(135deg, #2B3134 0%, #1A1E20 55%, #121517 100%)',
  edge: '#4A5255',
  // Already mixed with the background. Making the plate see-through would cost an extra layer in
  // every frame.
  plate: '#292F32',
  plateInside: '#1A1E20',
  plateHole: '#131719',
  plateArc: '#87A633',
  shine: 'linear-gradient(90deg, rgba(204,255,61,0), rgba(204,255,61,0.5), rgba(204,255,61,0))',
} as const;
