---
description: Use tailwind.config.ts for every visual value. Add a new token to the Tailwind config before using it in a component.
globs: "**/*.tsx, tailwind.config.ts, global.css, src/shared/theme/**, src/shared/utils/cn.ts"
alwaysApply: false
---

# Tailwind config first

`tailwind.config.ts` is the styling contract. A component may only use classes that this config already generates.

## When you need a new visual value

Do this before the class appears in a component:

1. Add the token under `src/shared/theme/`.
   - Colors: `themes.ts` (`ThemeColors`). Every theme (neon, light, midnight, crimson) gets a value. Store hex; the config turns it into an RGB CSS variable so `bg-primary/10` works.
   - Radius, shadow, opacity, z-index, motion, aspect ratio: `tokens.ts`.
   - Font size: `typography.ts` (`typeScale`).
2. Map it in `tailwind.config.ts` `theme.extend` if that file does not already read the token module.
3. If `cn()` must merge the new utility, add its class group in `src/shared/utils/cn.ts`.
4. Use the finished class in the component.

Spacing, width, height, min/max size, and gap stay on Tailwind's default scale (`p-4`, `gap-3`, `h-12`, `size-6`, `max-w-2xl`). Do not add a second scale for those.

## Do not

- Use a class, arbitrary value, or inline size that is not in the config yet.
- Write arbitrary values: `p-[13px]`, `text-[#123456]`, `w-[347px]`.
- Use raw palette classes: `bg-green-600`, `text-gray-500`.
- Put hex, px, or one-off `StyleSheet` values in a component when a token class can express them.
- Add the class in the component first and "update Tailwind later".

```tsx
// ❌ New radius used before it exists
<View className="rounded-[20px] bg-[#CCFF3D]" />

// ✅ Token in themes.ts / tokens.ts, mapped by tailwind.config.ts, then used
<View className="rounded-lg bg-primary" />
```

Semantic color classes already generated from `ThemeColors`: `bg-background`, `bg-surface`, `text-foreground`, `text-muted`, `border-border`, `bg-primary`, `text-primary-foreground`, `bg-destructive`, `bg-success`, `bg-warning`.
