import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

import {
  aspectRatios,
  opacity,
  shadows,
  typeScale,
  zIndices,
} from "@/shared/theme";

const keys = (tokens: object) => Object.keys(tokens);

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: keys(typeScale) }],
      shadow: [{ shadow: keys(shadows) }],
      aspect: [{ aspect: keys(aspectRatios) }],
      z: [{ z: keys(zIndices) }],
      opacity: [{ opacity: keys(opacity) }],
      "border-w": [{ border: ["hairline"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
