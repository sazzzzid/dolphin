---
paths:
  - "src/features/**/screens/**"
  - "src/**/*Skeleton*.{ts,tsx}"
  - "src/shared/components/feedback/**"
  - "src/shared/hooks/useSkeleton*.ts"
---

# Skeleton (Shimmer) Loading

How first-load placeholders look, move and end. This file owns skeletons. Empty, error and other loading states are in `ui-design-system.md` sections 10–12, and query setup is in `api-data.md`.

**Nothing here is built yet.** Build each piece with the first screen that loads real data, not before.

## 1. When to use

| Situation | Show |
| --- | --- |
| First load of content with a known shape: list, card, profile, stats | Skeleton |
| Next page of a list | 2 or 3 skeleton rows in `ListFooterComponent` |
| Image still loading | The `expo-image` blurhash if the backend sends one, otherwise a skeleton in the image box only |
| Button or form submit | `Button isLoading`. Never a skeleton |
| Sign-in and other forms, sheets with fixed text, toasts, errors | No skeleton |
| App start, while the session is checked | The splash screen stays up |
| Pull to refresh, background refetch, data already in cache | Keep the content visible |
| Titles, tabs and other fixed text | The real text, straight away |

## 2. Where the code goes

```
src/shared/components/feedback/
├── Skeleton.tsx          # One block: width, height, radius
├── SkeletonGroup.tsx     # Owns the one animation and the screen reader label
├── SkeletonText.tsx      # Built from Skeleton
├── SkeletonCard.tsx
└── SkeletonRow.tsx
src/shared/hooks/useSkeletonPhase.ts                        # The timing in section 5
src/features/workouts/hooks/useWorkoutList.ts               # useWorkouts + useSkeletonPhase
src/features/workouts/components/WorkoutListSkeleton.tsx    # Matches WorkoutListScreen
```

- Shared pieces know nothing about features: no "workout" or "meal" in names or props.
- A feature's skeleton lives in that feature's `components/`, because `screens/` holds only screens that routes render. Name it after what it copies, and change both in the same task.
- Create each file when a screen first needs it.
- Use what is installed: Reanimated for motion and React Native's `backgroundImage` gradient for the sweep. Don't add a gradient or skeleton package.

## 3. Look

- Copy the real layout: same size, spacing, corner radius and line count. Use the same Tailwind classes as the real component.
- Text blocks are about as tall as the font size. The last line is about 60% wide.
- No borders, shadows, icons or fake text inside blocks. Never use `primary`.
- Colours are two tokens, `skeleton` and `skeletonHighlight`. Add them to `ThemeColors` in `themes.ts` with the first skeleton, for all four themes:

  | Theme | `skeleton` | `skeletonHighlight` |
  | --- | --- | --- |
  | `neon` | `#202427` | `#292E30` |
  | `light` | `#E2E8F0` | `#F1F5F9` |
  | `midnight` | `#263348` | `#334155` |
  | `crimson` | `#312428` | `#412D32` |

- Blocks use `bg-skeleton`. The gradient reads `useTheme().colors`, so a theme change shows at once. No hex values in components.

## 4. Motion

- The highlight sweeps left to right in 1200 ms, linear, looping. In right-to-left languages (`I18nManager.isRTL`) it sweeps right to left.
- `SkeletonGroup` owns **one** shared value for the whole screen and passes it down, so every block stays in sync. Don't use Reanimated CSS animations here: each block would start its own.
- Animate `transform` on the UI thread. No React state, `setInterval` or `Animated`.
- Content fades in once over `motion.base` (250 ms). No stagger, and no `entering` / `exiting` on FlashList items.
- Stop the sweep when the screen loses focus, the app goes to the background, or the component unmounts.
- With Reduce Motion on (`useReducedMotion()`), blocks are still: no sweep and no pulse.
- If frames drop on a mid-range Android phone in a release build, ship still blocks. Don't try to detect slow phones in code.

## 5. Timing

`useSkeletonPhase` is the only place with these timers. The three numbers are named constants beside it.

| Time | What happens |
| --- | --- |
| 0–250 ms | No skeleton, but its space is reserved |
| Once shown | Stays for at least 400 ms, so it doesn't flash |
| 10 s without data | `ErrorView` with Retry |

- The 400 ms applies only to a skeleton that is already visible. Never delay a reply just to show the shimmer.
- **The 10 s covers the whole load, including retries.** One request may take 15 s (`core/api/http.ts`) and a query retries twice, so the request is often still running when the error appears. Let it run.
- If the reply arrives after the error, show the content and remove the error.
- **Retry after the 10 s limit must cancel first:** `await queryClient.cancelQueries({ queryKey })`, then `refetch()`. On its own, `refetch()` joins the request that is already running. The feature's combining hook does this, because it can import the query key and a screen can't. Then the skeleton and the 10 s start again.
- In the background the 10 s pauses. On return it continues with the time left.
- Clear every timer on unmount.

## 6. States

Every screen or section that loads data handles all eight. The conditions are TanStack Query fields.

| # | State | Condition | Show |
| --- | --- | --- | --- |
| 1 | Loading, no data | `isLoading` | Skeleton |
| 2 | Loading, has data | `isFetching` and `data` | Content |
| 3 | Success | `data` | Content |
| 4 | Success, empty | `data` has no items | `EmptyState` |
| 5 | Error, no data | `isLoadingError`, or past 10 s | `ErrorView` with Retry |
| 6 | Error, has data | `isRefetchError` | Content and a `Banner` |
| 7 | Offline, no data | `isPending` and `fetchStatus === 'paused'` | Offline `ErrorView` with Retry |
| 8 | Offline, has data | offline and `data` | Content and the offline `Banner` |

- Use `isLoading` for the skeleton, not `isPending`. `isPending` is also true when the query is paused offline or turned off with `enabled: false`, so the skeleton would never end.
- Check for `data` before errors, so a failed refetch never hides content.
- **7 and 8 need `onlineManager`, which isn't connected yet** (`expo-network` isn't installed; ask first). Until then, being offline ends as a `NETWORK` error and shows as state 5 or 6.

```tsx
const { data, phase, retry } = useWorkoutList(filters);

if (data) return <WorkoutList workouts={data} />; // handles its own empty state
if (phase === 'error') return <ErrorView onRetry={retry} />;
return <WorkoutListSkeleton isVisible={phase === 'skeleton'} />; // keeps its space when hidden
```

- `useWorkoutList` combines `useWorkouts` with `useSkeletonPhase`. `useWorkouts` itself still returns the query result unchanged (`api-data.md`).
- `phase` stays `'skeleton'` for the 400 ms minimum, and `useWorkoutList` returns `data` only after it.

## 7. Edge cases

- **Several requests on one screen:** each section has its own query, skeleton and error. One failure never blanks the others.
- **401 while loading:** stop the shimmer. `core/auth` refreshes silently or the route guard goes to sign in (`security-auth.md`). Screens never handle it.
- **Filter, search or tab change:** the value is in the query key and `signal` goes to `apiClient`, so old replies are ignored. Search keeps the old results with `keepPreviousData`. A tab with nothing cached shows a skeleton.
- **Unknown item count:** fill the visible screen, 8 rows at most.
- **Failed image:** a placeholder, not a skeleton.
- **Missing image or optional field after loading:** leave it out or show a placeholder. Never a skeleton.
- **Small phones (360 wide) and tablets:** flexible widths (`w-full`, `flex-1`, percentages). The app is portrait only.
- **Text at 200%:** multiply text block heights by `fontScale` from `useWindowDimensions()`.

## 8. Accessibility

- `SkeletonGroup` has two parts, because hiding a view also hides its own label:
  - An outer view with `accessible`, `accessibilityState={{ busy: true }}` and a translated `accessibilityLabel` such as "Loading workouts".
  - An inner view around the blocks with `accessibilityElementsHidden` (iOS) and `importantForAccessibility="no-hide-descendants"` (Android).
- Announce loading once per screen, never per block, and only when the skeleton appears. Announce errors too.
- Blocks can't be tapped or focused.
- The label goes through `t()` (`user-text.md`).

## 9. Tests

Use Jest fake timers on `useSkeletonPhase`, and the real query hook with a mocked fetcher on the screen:

- A reply before 250 ms never shows a skeleton.
- A reply at 300 ms keeps the skeleton until 650 ms.
- No reply by 10 s shows the error, and a late reply replaces it.
- Retry cancels the old request and starts a new one.
- Leaving the screen leaves no timers running.

## 10. Before finishing

- [ ] No layout jump when content appears
- [ ] A fast reply (under 250 ms) shows no skeleton
- [ ] Slow, failed and empty states work, and offline once `onlineManager` is connected
- [ ] All four themes, Reduce Motion and 200% text work
- [ ] No animation or timer runs after leaving the screen
- [ ] Checked on both iOS and Android
