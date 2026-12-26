type TypeStyle = { size: number; lineHeight: number; letterSpacing?: string };

export const typeScale = {
  /** One big number that a page is about. */
  hero: { size: 72, lineHeight: 80, letterSpacing: '-0.02em' },
  display: { size: 36, lineHeight: 44, letterSpacing: '-0.04em' },
  h1: { size: 30, lineHeight: 36, letterSpacing: '-0.02em' },
  h2: { size: 24, lineHeight: 32, letterSpacing: '-0.02em' },
  h3: { size: 20, lineHeight: 28 },
  'body-lg': { size: 18, lineHeight: 28 },
  body: { size: 16, lineHeight: 24 },
  'body-sm': { size: 14, lineHeight: 20 },
  label: { size: 14, lineHeight: 20 },
  caption: { size: 12, lineHeight: 16 },
  overline: { size: 10, lineHeight: 14, letterSpacing: '0.08em' },
  button: { size: 14, lineHeight: 20 },
} as const satisfies Record<string, TypeStyle>;

export const toTailwindFontSize = (scale: Record<string, TypeStyle>) =>
  Object.fromEntries(
    Object.entries(scale).map(([name, style]) => [
      name,
      [
        `${style.size}px`,
        {
          lineHeight: `${style.lineHeight}px`,
          ...(style.letterSpacing && { letterSpacing: style.letterSpacing }),
        },
      ],
    ]),
  ) as Record<string, [string, { lineHeight: string; letterSpacing?: string }]>;
