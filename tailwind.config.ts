import nativewindPreset from 'nativewind/preset';
import { hairlineWidth } from 'nativewind/theme';
import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

import {
  DEFAULT_THEME,
  TOKEN_NAMES,
  cssVarName,
  themes,
  toCssVars,
  tokenClassName,
} from './src/shared/theme/themes';
import {
  aspectRatios,
  motion,
  opacity,
  radius,
  shadows,
  zIndices,
} from './src/shared/theme/tokens';
import { fontFamily, toTailwindFontSize, typeScale } from './src/shared/theme/typography';

const colors = Object.fromEntries(
  TOKEN_NAMES.map((token) => [
    tokenClassName(token),
    `rgb(var(${cssVarName(token)}) / <alpha-value>)`,
  ]),
);

const toPx = (values: Record<string, number>) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value}px`]));

const toStrings = (values: Record<string, number | string>, unit = '') =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${value}${unit}`]));

const config = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [nativewindPreset],
  darkMode: 'class',
  theme: {
    extend: {
      colors,
      fontFamily: Object.fromEntries(
        Object.entries(fontFamily).map(([name, family]) => [name, [`"${family}"`]]),
      ),
      fontSize: toTailwindFontSize(typeScale),
      borderRadius: toPx(radius),
      borderWidth: { hairline: hairlineWidth() },
      opacity: toStrings(opacity),
      boxShadow: shadows,
      aspectRatio: aspectRatios,
      zIndex: toStrings(zIndices),
      transitionDuration: toStrings(motion, 'ms'),
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({ ':root': toCssVars(themes[DEFAULT_THEME].colors) });
    }),
  ],
} satisfies Config;

export default config;
