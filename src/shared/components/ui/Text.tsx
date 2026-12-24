import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { cn } from "@/shared/utils/cn";

const TEXT_VARIANT_CLASS = {
  display: "text-display font-bold",
  h1: "text-h1 font-bold",
  h2: "text-h2 font-bold",
  h3: "text-h3 font-semibold",
  bodyLg: "text-body-lg",
  body: "text-body",
  bodySm: "text-body-sm",
  label: "text-label font-semibold",
  caption: "text-caption",
  overline: "text-overline font-semibold uppercase",
  button: "text-button font-semibold",
} as const;

export type TextVariant = keyof typeof TEXT_VARIANT_CLASS;

const HEADING_VARIANTS: ReadonlySet<TextVariant> = new Set([
  "display",
  "h1",
  "h2",
  "h3",
]);

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  className?: string;
};

export function Text({
  variant = "body",
  className,
  accessibilityRole,
  ...rest
}: TextProps) {
  return (
    <RNText
      accessibilityRole={
        accessibilityRole ??
        (HEADING_VARIANTS.has(variant) ? "header" : undefined)
      }
      className={cn("text-foreground", TEXT_VARIANT_CLASS[variant], className)}
      {...rest}
    />
  );
}
