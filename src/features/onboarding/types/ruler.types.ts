export type RulerScale = {
  /** Whole numbers, both included. */
  min: number;
  max: number;
  /** The space between two lines. */
  step: number;
  /** Every how many lines there is a longer one. */
  middleEvery: number;
  /** Every how many lines there is the longest one, with a label. */
  labelEvery: number;
  toLabel: (value: number) => string;
  /** Adds a unit to the label. */
  labelKey?: 'units:value.ft';
};
