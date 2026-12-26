import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { type Typeface, useTypeface } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const TEXT_VARIANT_CLASS = {
  hero: 'text-hero font-bold',
  display: 'text-display font-bold',
  h1: 'text-h1 font-bold',
  h2: 'text-h2 font-bold',
  h3: 'text-h3 font-semibold',
  bodyLg: 'text-body-lg',
  body: 'text-body',
  bodySm: 'text-body-sm',
  label: 'text-label font-semibold',
  caption: 'text-caption',
  overline: 'text-overline font-semibold uppercase',
  button: 'text-button font-semibold',
} as const;

type TextVariant = keyof typeof TEXT_VARIANT_CLASS;

/** Comes after the class of the variant, so it replaces the size where both have one. */
const TYPEFACE_CLASS: Record<Typeface, Partial<Record<TextVariant, string>>> = {
  system: {},
  brand: {
    hero: 'font-heading text-heading-hero',
    display: 'font-heading text-heading-xl',
    h1: 'font-heading text-heading-lg',
    h2: 'font-heading text-heading-md',
    h3: 'font-heading text-heading-sm',
    button: 'text-body',
  },
};

const HEADING_VARIANTS: ReadonlySet<TextVariant> = new Set(['display', 'h1', 'h2', 'h3']);

type TextProps = RNTextProps & {
  variant?: TextVariant;
  className?: string;
};

export function Text({ variant = 'body', className, accessibilityRole, ...rest }: TextProps) {
  const typeface = useTypeface();

  return (
    <RNText
      accessibilityRole={
        accessibilityRole ?? (HEADING_VARIANTS.has(variant) ? 'header' : undefined)
      }
      className={cn(
        'text-foreground',
        typeface === 'brand' && 'font-body',
        TEXT_VARIANT_CLASS[variant],
        TYPEFACE_CLASS[typeface][variant],
        className,
      )}
      {...rest}
    />
  );
}
