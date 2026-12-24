---
paths:
  - "**/*.tsx"
  - "tailwind.config.ts"
  - "global.css"
  - "src/shared/theme/**"
---

# UI & Design System

Stack: NativeWind v4 · Tailwind CSS 3.4 · Reanimated 4 · Skia · expo-image · lucide-react-native · @gorhom/bottom-sheet · FlashList.

## 1. Design System

Token values live in `src/shared/theme/`. Classes come from `tailwind.config.ts`, which reads those tokens. A new color, radius, font size, shadow, or duration is added there before a component uses it. See `tailwind-config.md`.

```
src/shared/theme/
├── themes.ts           # Named themes and semantic colors (hex). Config emits RGB CSS vars.
├── tokens.ts           # Radius, shadow, opacity, z-index, motion, aspect ratio
├── typography.ts       # typeScale (font sizes)
├── ThemeContext.ts     # useTheme() for JS consumers
├── interop.ts          # cssInterop registrations
└── index.ts
tailwind.config.ts      # Maps those tokens into utilities
```

- **Semantic tokens only** in components: `bg-background`, `bg-surface`, `text-foreground`, `text-muted`, `border-border`, `bg-primary`, `text-primary-foreground`, `bg-destructive`, `bg-success`, `bg-warning`. Never use raw palette classes like `bg-green-600` or `text-gray-500`.
- Colors are hex on `ThemeColors` in `themes.ts`, one value per theme (`neon`, `light`, `midnight`, `crimson`). `tailwind.config.ts` converts them to `rgb(var(--color-…) / <alpha-value>)` so `bg-primary/10` works. Do not add a second light/dark map in `tokens.ts`.
- Radius utilities are `rounded-sm` (6px), `rounded-md` (10px), `rounded-lg` (16px), `rounded-xl` (24px).
- Use the **default Tailwind 4px spacing scale only** (`p-4`, `gap-3`, `h-12`, `size-6`). No arbitrary values (`p-[13px]`, `text-[#123456]`). No second spacing, height, or size scale. If a non-spacing value is reused, add it with `tailwind-config.md`.
- Typography:
  - Every piece of text goes through `shared/components/ui/Text` with a `variant` (`display`, `h1`, `h2`, `h3`, `body`, `bodySm`, `caption`, `label`, `button`). Never use raw `<Text>` from `react-native` in features.
  - Custom fonts, once embedded with the `expo-font` config plugin, use one family per weight. Never use `fontWeight` on those custom fonts, because Android ignores it. Until a font file is loaded, `Text` uses Tailwind weight utilities (`font-bold`, `font-semibold`).
- Icons: `lucide-react-native` only, with sizes from tokens (`16 | 20 | 24 | 32`) and color from `useTheme().colors`.

## 2. Theme Management

- `src/providers/ThemeProvider.tsx` is the only place theme values are applied. It reads `usePreferencesStore`, writes CSS variables with `vars(toCssVars(...))`, and sets NativeWind's color scheme. Do not add a second provider under `src/shared/theme/`.
- The first render uses `DEFAULT_THEME` so server HTML and the client hydration match. The saved preference is applied after mount.
- JS consumers that can't use `className` (lucide `color`, Skia paints, Reanimated `interpolateColor`, `StatusBar`, `RefreshControl tintColor`, navigation theme) read from `useTheme().colors`, which resolves to the same tokens. Never hardcode a hex value in a component.
- Pass a matching theme to Expo Router's navigation `ThemeProvider` (`expo-router`), so headers, tab bars and screen backgrounds follow the app theme.
- Theme preference is `ThemeName | "system"` in `preferences.store.ts` (Zustand `persist` backed by `expo-sqlite/kv-store`). `system` resolves to `light` or `DEFAULT_THEME` from the device scheme.

## 3. NativeWind Standards

- NativeWind `className` is the **default** styling method for layout, spacing, color, typography, borders and radius.
- Class names must be **static, complete strings**. Tailwind compiles them at build time.
  ```tsx
  // ❌ className={`bg-${color}-500`}
  // ✅ const VARIANT_CLASS = { primary: 'bg-primary', danger: 'bg-destructive' } as const;
  //    className={VARIANT_CLASS[variant]}
  ```
- Merge classes with `cn()` from `shared/utils/cn.ts` (`clsx` + `tailwind-merge`). Shared components accept `className`, and it's merged **last** so callers can override:
  ```tsx
  className={cn('rounded-lg bg-surface p-4', isSelected && 'border-2 border-primary', className)}
  ```
- Define variants with typed lookup maps (see section 6). Never build variants by concatenating strings.
- Third-party components that don't accept `className` get registered once with `cssInterop` in `src/shared/theme/interop.ts`, e.g. `cssInterop(Image, { className: 'style' })` for `expo-image`. Never wrap them separately in each feature.
- Use `contentContainerClassName` / `columnWrapperClassName` on scroll views and lists instead of style objects.
- Order classes as layout, then box, then spacing, then typography, then color, then state (`dark:`, `active:`, `disabled:`). Prettier (`prettier-plugin-tailwindcss`) sorts them.
- `global.css` contains only the Tailwind directives. No custom CSS rules beyond them.

## 4. StyleSheet Standards

Use `StyleSheet.create` **only** for:

- Reanimated animated styles (`useAnimatedStyle`) and gesture-driven values.
- Values computed at runtime (measured layout, progress %, chart dimensions, insets math).
- Complex reusable component internals where utilities would be unreadable, such as multi-layer shadows, Skia overlays and platform-specific style blocks.
- Third-party style props with no `className` equivalent.

Rules:

- Put `StyleSheet.create` at the bottom of the file. Never create style objects inline in render, except dynamic values.
- Values come from `tokens.ts` / `useTheme()`. No literal colors, font sizes or spacing.
- You can combine them: `className` for static styling plus `style` for dynamic or animated values on the same element.
- Use `StyleSheet.hairlineWidth` for hairline borders. Shadows use the shared `shadow` tokens (New Architecture supports `boxShadow`), so iOS and Android look the same.

## 5. Responsive Design

- Build layouts with flexbox (`flex-1`, `gap`, `%`, `aspect-*`). No fixed widths or heights for containers. Fixed sizes are only for icons, avatars and touch targets.
- Read dimensions with `useWindowDimensions()`. Never call `Dimensions.get()` at module scope, because it doesn't update.
- Breakpoints (NativeWind `sm:` / `md:` / `lg:`, based on window width) are for tablet and large-phone adaptations: multi-column grids, max content width (`max-w-2xl self-center w-full`), side-by-side layouts.
- Shared `useBreakpoint()` hook in `shared/hooks` for JS logic (e.g. `FlashList` `numColumns`).
- Text must survive large font scales (up to 200%). Let it wrap, avoid fixed-height text containers, and use `numberOfLines` + `ellipsizeMode` deliberately.
- Images use `expo-image` with `contentFit`, explicit `aspect-*`, a `placeholder` (blurhash) and `transition`. Bundle 1x/2x/3x assets.
- Orientation and tablet support are declared in `app.config.ts` (`orientation`, `ios.supportsTablet`). If tablets are supported, test layouts on them.
- Test on a small device (iPhone SE / ~360dp Android), a standard phone, a large phone, and a tablet (if supported).

## 6. Component Reusability

- Use the shared library in `src/shared/components/` before building any UI:
  | Category    | Components                                                                                                                                                |
  | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `ui/`       | `Text`, `Button`, `IconButton`, `Input`, `TextArea`, `Select`, `Checkbox`, `Switch`, `Chip`, `Badge`, `Avatar`, `Card`, `Divider`, `ProgressBar`, `Image` |
  | `layout/`   | `Screen`, `Container`, `Stack`/`Row`, `Spacer`, `KeyboardAvoider`, `Section`, `ListItem`                                                                  |
  | `feedback/` | `Skeleton`, `Loader`, `EmptyState`, `ErrorView`, `Toast`, `Banner`, `ConfirmDialog`                                                                       |
  | `overlay/`  | `BottomSheet` (wraps @gorhom), `Modal`, `ActionSheet`                                                                                                     |
  | `form/`     | `FormField`, `FormInput`, `FormSelect` (React Hook Form `Controller` bindings + error display)                                                            |
- Every shared component has typed variant/size props, a `className` override, forwarded native props + `ref` (React 19 ref-as-prop), accessible defaults, and support for both themes.
  ```tsx
  const BUTTON_VARIANT = {
    primary: "bg-primary active:opacity-80",
    secondary: "bg-surface border border-border",
    ghost: "bg-transparent",
    destructive: "bg-destructive",
  } as const;
  const BUTTON_SIZE = {
    sm: "h-9 px-3",
    md: "h-12 px-4",
    lg: "h-14 px-6",
  } as const;

  type ButtonProps = PressableProps & {
    title: string;
    variant?: keyof typeof BUTTON_VARIANT;
    size?: keyof typeof BUTTON_SIZE;
    isLoading?: boolean;
    leftIcon?: LucideIcon;
    className?: string;
  };
  ```
- Feature components compose shared components. They don't restyle them heavily. If you need a new look in more than one place, add a variant.
- Overlays: `@gorhom/bottom-sheet` through the shared `BottomSheet` for contextual actions and forms, Expo Router modal routes for full flows, and `ConfirmDialog` for destructive confirmations. Don't use RN `Alert` for anything except system-level confirmations.

## 7. Visual Consistency

- Screen anatomy: `Screen` (safe area + background), then header (Expo Router) or `ScreenHeader`, then content with horizontal padding `px-4`, then an optional sticky footer action.
- Spacing rhythm: `gap-2` inside a component, `gap-4` between components, `gap-6`/`gap-8` between sections. Screen padding is `px-4` (tablet `md:px-8`).
- Visual hierarchy: one primary action (`Button variant="primary"`) per screen or section. Secondary actions use `secondary`/`ghost`.
- Radius: inputs/buttons `rounded-md`, cards `rounded-lg`, sheets/modals `rounded-xl` (top only). Don't mix them.
- Feedback for interactions: pressed state (`active:opacity-80` or scale with Reanimated), `disabled:opacity-50`, and haptics (`expo-haptics`, if added) for key actions only.
- Motion: durations and easings come from tokens (`fast 150ms`, `base 250ms`, `slow 400ms`). Use Reanimated layout animations (`FadeIn`, `LinearTransition`) sparingly and consistently. Respect reduced motion.
- Charts and progress visuals (Skia) use the theme tokens and the same typography.

## 8. Accessibility

- Every interactive element has:
  - `accessibilityRole` (`button`, `link`, `checkbox`, `switch`, `tab`, `header`, `adjustable`, `image`, `search`),
  - an `accessibilityLabel` when there is no visible text (icon buttons always),
  - an `accessibilityHint` when the result isn't obvious,
  - `accessibilityState` (`disabled`, `selected`, `checked`, `busy`, `expanded`).
- Touch targets are at least 44×44pt (iOS) / 48×48dp (Android). Use `hitSlop` for small icons.
- Contrast is at least 4.5:1 for body text and 3:1 for large text and UI elements, in **both** themes. Never convey meaning by color alone; add an icon or text.
- Headings use `accessibilityRole="header"` (the `Text` `h1`–`h3` variants set it automatically).
- Group related content (`accessible` on a card container, with a combined label) so screen readers don't stop on each fragment. Mark decorative images and icons `accessible={false}` / `importantForAccessibility="no"`.
- Dynamic updates (errors, timer milestones, saved toasts) are announced with `AccessibilityInfo.announceForAccessibility` or `accessibilityLiveRegion="polite"` (Android).
- Forms: label every input (`FormField` links the label and error), announce validation errors, and move focus to the first invalid field on submit.
- Skia and chart visuals provide a text alternative (an `accessibilityLabel` summary like "Weekly calories: 12,400 of 14,000 goal").
- Respect font scaling, Reduce Motion (`useReducedMotion`), and Bold Text / Increase Contrast where feasible.
- Verify new screens with VoiceOver (iOS) and TalkBack (Android): reading order, labels and focus after navigation or modal close.

## 9. Dark Mode

- The app has four themes (`neon`, `light`, `midnight`, `crimson`) plus `system` (default). Below, "dark mode" means any theme except `light`. `app.config.ts` has `userInterfaceStyle: 'automatic'`, otherwise iOS/Android always report light.
- Dark mode works **only through semantic tokens**. Ideally features never contain `dark:` classes. Use `dark:` in shared components only for rare exceptions not covered by tokens.
- Every new token needs a light **and** a dark value. Every new screen and component is checked in both themes before it's done.
- In dark mode, show elevation with surface color steps (`surface`, `surface-elevated`), not shadows. Don't use pure `#000` backgrounds behind text-heavy content.
- These follow the theme too: status bar (`expo-status-bar` `style="auto"`), navigation theme, `expo-system-ui` root background, splash (`expo-splash-screen` `dark` config), keyboard appearance (`keyboardAppearance`), `RefreshControl` and `ActivityIndicator` tint, bottom-sheet background/handle, and Skia charts.
- Images and illustrations need dark-safe variants or transparent backgrounds. Logos get light and dark versions.
- No flash of the wrong theme on launch: apply the saved preference before hiding the splash.

## 10. Empty States

- Every list, search, feed and dashboard section handles an empty result, using the shared `EmptyState` (example copy is in English for readability; real copy goes through `t()`):
  ```tsx
  <EmptyState
    icon={Dumbbell}
    title="No workouts yet"
    description="Create your first workout plan to start tracking progress."
    action={{ label: "Create workout", onPress: handleCreate }}
  />
  ```
- Empty states depend on the context. Each case gets its own copy and action:
  | Case                                      | Message focus         | Action                      |
  | ----------------------------------------- | --------------------- | --------------------------- |
  | First use (no data ever)                  | Value + how to start  | Primary CTA (create/add)    |
  | No search results                         | Echo the query        | Clear search / adjust terms |
  | Filters hide everything                   | Filters are active    | Reset filters               |
  | Completed / cleared (e.g. all tasks done) | Positive confirmation | Optional next step          |
- Never show a blank screen, a bare "No data", or an error-styled empty state.
- Empty states are centered within the available space, scroll with pull-to-refresh where data can arrive, and use `ListEmptyComponent` on `FlashList`.

## 11. Loading States

- Choose the indicator by context:
  | Situation                                       | Indicator                                                           |
  | ----------------------------------------------- | ------------------------------------------------------------------- |
  | First load of a screen/list (`isPending`)       | `Skeleton` matching final layout                                    |
  | Background refetch (`isFetching && !isPending`) | No blocking UI; optional subtle header indicator                    |
  | Pull to refresh                                 | `RefreshControl` bound to `isRefetching`                            |
  | Pagination (`isFetchingNextPage`)               | Small `Loader` in `ListFooterComponent`                             |
  | Button-triggered mutation (`isPending`)         | `Button isLoading` (spinner + disabled), never a full-screen loader |
  | Blocking app-level work (auth bootstrap)        | Splash screen stays visible                                         |
- Skeletons copy the real layout's dimensions so nothing shifts when content arrives. They use a Reanimated shimmer/pulse that becomes static when Reduce Motion is on, and set `accessibilityState={{ busy: true }}` with an `accessibilityLabel="Loading workouts"`.
- Avoid flicker. Don't show a loader for fast responses (delay the indicator ~300ms or use `placeholderData` / cached data).
- Never block the whole screen while cached data is available. Show the stale data and refresh in the background.
- Use optimistic updates for quick, reversible actions (like, toggle, check-off), with rollback on error.

## 12. Error States

- Never show raw error text, stack traces, HTTP codes or Zod's default messages to users. Schema messages are our own i18n keys (`forms.md` section 2.2). Map `AppError.code` to friendly copy in one place (`core/errors/errorMessages.ts`):
  | Code                 | Message                                                | Action     |
  | -------------------- | ------------------------------------------------------ | ---------- |
  | `NETWORK`            | "You're offline. Check your connection and try again." | Retry      |
  | `TIMEOUT` / `SERVER` | "Something went wrong on our side. Please try again."  | Retry      |
  | `UNAUTHORIZED`       | (no message, redirect to login)                        | —          |
  | `NOT_FOUND`          | "This item is no longer available."                    | Go back    |
  | `VALIDATION`         | Field-level messages                                   | Fix fields |
  | `UNKNOWN`            | "Something went wrong. Please try again."              | Retry      |
- Where each error appears:
  | Scope                         | Pattern                                                                           |
  | ----------------------------- | --------------------------------------------------------------------------------- |
  | Whole screen failed (no data) | `ErrorView` with icon, message, **Retry** (`refetch`)                             |
  | Section failed, rest OK       | Inline error card in that section only                                            |
  | Mutation failed               | `Toast` (error variant) + keep user input intact                                  |
  | Form validation               | Inline under the field via `FormField` (translated schema key, `forms.md`), announced to screen readers |
  | Offline                       | Persistent `Banner` at top; cached data stays visible                             |
  | Render crash                  | Route `ErrorBoundary` with "Try again" + "Go home"                                |
- When data exists but a refetch fails, keep showing the data and surface a non-blocking toast or banner, not a full error screen.
- Error UI uses `destructive` tokens plus an icon and text. It's accessible (`accessibilityRole="alert"` / live region) and works in both themes.
- Every error state gives the user a way forward: retry, go back, edit input, or contact support. Never leave a dead end.
