---
paths:
  - "src/**/*.tsx"
---

# Performance Basics

For gestures, Skia, worklets or profiling, read `docs/rules-later/animation-performance.md` first.

- **React Compiler is on.** Don't add `useMemo`, `useCallback` or `memo` by hand unless a profile shows a need.
- **Lists:** `FlashList` for anything that can pass ~20 items, with a stable `keyExtractor`. Never put a vertical list inside a vertical `ScrollView`. Rows keep no local state, because rows are recycled.
- **Images:** `expo-image`, with a size, `contentFit` and a `placeholder`. In lists, set `recyclingKey`.
- **Animation:** Reanimated only, on `transform` and `opacity`. CSS transitions for simple changes. Never animate with `setState`. Respect Reduce Motion.
- **Startup:** the root layout and `AppProviders` hold providers, theme and splash only.
- Clean up every listener and timer. No timers running in the background: store the start time and calculate.
- Judge speed only in a release build.
