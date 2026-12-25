# Animation & Performance

Stack: Reanimated 4.7 · react-native-worklets 0.13 · Gesture Handler 3 · Skia 2 · FlashList 2 · expo-image · New Architecture · Hermes.
Targets: **60 fps** on a mid-range Android phone (and 120 fps on ProMotion/high-refresh devices where feasible). No dropped frames during gestures or navigation.

## 1. Animation Standards

- Choose the animation tool by need:
  | Need                                                                 | Tool                                                                           |
  | -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
  | Simple state-driven transition (opacity, color, size on prop change) | Reanimated 4 **CSS transitions** (`transitionProperty`, `transitionDuration`)  |
  | Declarative keyframe loops (pulse, spinner)                          | Reanimated 4 **CSS animations** (`animationName`, `animationDuration`)         |
  | Skeleton shimmer                                                     | One shared value per screen (`skeleton-loading.md`)                            |
  | Gesture-driven, interruptible, physics-based                         | Shared values + `useAnimatedStyle` + `withSpring` / `withTiming` / `withDecay` |
  | Mount/unmount, list reorder                                          | Layout animations (`entering`, `exiting`, `layout={LinearTransition}`)         |
  | Custom drawing / charts / particles                                  | Skia driven by shared values                                                   |
- Don't use React Native's `Animated` API or `LayoutAnimation` in new code. Don't animate with `setState` + `setInterval` / `requestAnimationFrame`.
- Animate **`transform` and `opacity`** whenever possible. Animating `width`, `height`, `top`, `margin` or `padding` triggers layout on every frame; do it only when unavoidable.
- Durations and easings come from theme tokens (`fast 150ms`, `base 250ms`, `slow 400ms`). Springs use the shared presets in `shared/theme/motion.ts`.
- Respect Reduce Motion with `useReducedMotion()` or `ReduceMotion.System` on animations. Replace motion with an instant change or a fade.
- Cancel running animations on unmount and when a gesture interrupts them (`cancelAnimation(sv)`).
- Use layout animations sparingly. **Never** put `entering`/`exiting` on FlashList items, because recycling breaks them.
- The worklets Babel plugin is configured by `babel-preset-expo`. Don't add `react-native-reanimated/plugin` or `react-native-worklets/plugin` manually.

## 2. Worklets Standards

- Keep worklets small and pure: math, interpolation, clamping, and setting shared values. No API calls, no logging loops, no heavy computation, no large object traversal.
- Read and write shared values only inside worklets and handlers, using `.value` or `.get()` / `.set()`. **Never read `.value` during render.**
- Compute derived values with `useDerivedValue`. React to shared-value changes with `useAnimatedReaction`. Don't recompute in multiple `useAnimatedStyle` hooks.
- Cross threads deliberately and rarely, using the current worklets API (`scheduleOnRN` / `scheduleOnUI`; `runOnJS` / `runOnUI` are legacy in Reanimated 4):
  ```ts
  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    }) // UI thread
    .onEnd(() => {
      if (translateX.value > SWIPE_THRESHOLD)
        scheduleOnRN(onDismiss); // one JS call at the end
      else translateX.value = withSpring(0, SPRING.snappy);
    });
  ```
- Never call a JS function every frame (`onUpdate`, `useFrameCallback`) from the UI thread.
- Worklets capture closures. Don't capture large arrays or objects, or whole stores. Pass primitives or shared values.
- Functions called from worklets must themselves be worklets (`'worklet'` directive), or the shared helpers in `shared/utils/worklets.ts`.
- `useFrameCallback` is only for genuinely per-frame logic (physics, timers on the UI thread), and you must deactivate it when idle.

## 3. Gesture Handling

- Use `react-native-gesture-handler` for anything beyond a simple press: pan, pinch, rotation, long-press with drag, swipe-to-delete, drag-to-reorder, sheets and carousels.
- `GestureHandlerRootView` wraps the app once in `AppProviders` (`style={{ flex: 1 }}`).
- Use the gesture objects API (`Gesture.Pan()` … with `GestureDetector`, or the v3 hook API used consistently across the project). Don't use the legacy `PanGestureHandler`-style components. Keep gesture definitions stable (memoized or defined in a hook).
- Gesture callbacks run as worklets on the UI thread and update shared values directly. They never set React state per event.
- Compose gestures explicitly: `Gesture.Simultaneous`, `Gesture.Exclusive`, `Gesture.Race`, plus `.simultaneousWithExternalGesture` / `.requireExternalGestureToFail` for scroll views and sheets.
- Configure thresholds (`activeOffsetX`, `failOffsetY`, `minDistance`) so horizontal swipes don't steal vertical scrolling, and the other way round.
- Simple taps use `Pressable` (shared `Button`/`IconButton`). Don't wrap every button in a `GestureDetector`.
- Gesture-driven UI needs accessible alternatives (e.g. a delete button as well as swipe-to-delete, `accessibilityActions`).
- Test gestures on a real device on both platforms. Simulators don't show real performance or touch behaviour.

## 4. UI Thread Optimization

- While an animation or gesture is running, the JS thread must stay free: no `setState` per frame, no data fetching, no heavy `map`/`filter`/`sort`, no synchronous storage access.
- Defer non-urgent work until after transitions:
  - `useTransition` / `useDeferredValue` for expensive re-renders (filters, search results).
  - Navigation: start heavy work in `useFocusEffect` after the transition, or render a skeleton first and the heavy content once the screen is focused.
- Move heavy pure computation (aggregating workout history, nutrition totals) out of render. Memoize it, compute it in TanStack Query `select`, or precompute and store it in SQLite.
- Never block the JS thread with large synchronous JSON parsing or loops over thousands of items during interaction. Paginate or chunk the work.
- Throttle or debounce JS-side reactions to continuous input (scroll, text input). Use `useAnimatedScrollHandler` for scroll-driven UI, not `onScroll` + state.
- Watch the Perf Monitor during development. A JS FPS dip during animation is a bug, even if UI FPS stays at 60.

## 5. Skia Usage

- Use Skia **only** where Views can't do the job well: custom charts (progress rings, calorie/weight graphs), complex shaders and gradients, blur/glass effects, particles, and custom drawn shapes or paths.
- Don't use Skia for things NativeWind/Views handle: cards, simple gradients, rounded boxes, plain progress bars, icons (use lucide).
- Performance rules:
  - Drive Skia props **directly with Reanimated shared values / `useDerivedValue`**. No React re-render per frame.
  - Build paths and shaders once (`useMemo` / `Skia.Path.Make()` outside render). Interpolate with `path.interpolate` in worklets; don't rebuild strings each frame.
  - Size canvases to the area they need. Don't use full-screen canvases for small graphics.
  - Load images and fonts with `useImage` / `useFont` once, and reuse them.
- Every Skia visual has a text alternative for accessibility (see `ui-design-system.md`).
- Skia adds to bundle size and startup time. Import it only in features that use it, never in the root layout or shared primitives. On web, Skia needs the CanvasKit loader, so lazy-load Skia screens there.

## 6. List Optimization

- **FlashList 2** for any list that can grow beyond ~20 items, or has images, or scrolls horizontally inside a vertical list. Use `ScrollView` + `map` only for short, static content.
- Never put a vertical list inside a vertical `ScrollView`. Use `ListHeaderComponent` / `ListFooterComponent` or sections instead.
- FlashList rules:
  ```tsx
  <FlashList
    data={workouts}
    keyExtractor={(item) => item.id}
    renderItem={renderWorkoutItem} // stable reference, not an inline component
    getItemType={(item) => item.type} // when rows have different layouts
    ListEmptyComponent={<WorkoutsEmpty />}
    onEndReached={hasNextPage ? fetchNextPage : undefined}
    onEndReachedThreshold={0.5}
  />
  ```
  - Keep item components light. Pass primitives or stable objects as props.
  - **Recycling-safe items:** no `key` props inside item trees, and no local state that leaks between recycled rows. Use FlashList's `useRecyclingState`, or derive state from the item.
  - `expo-image` inside items sets `recyclingKey={item.id}`.
  - Use `getItemType` for heterogeneous rows, so recycling reuses matching layouts.
  - No layout animations on items. Avoid heavy Skia canvases in rows (use a static image, or render the chart only when the row is visible).
- Use infinite pagination with `useInfiniteQuery`. Never load unbounded datasets into memory.
- Horizontal carousels use FlashList `horizontal` (or a Reanimated carousel) with fixed item widths.

## 7. Image Optimization

- Use `expo-image` (through the shared `Image`) everywhere. Never use `Image` from `react-native`.
- Required props: explicit size (or `aspect-*`), `contentFit`, `placeholder` (blurhash/thumbhash from the API when available), `transition={200}`.
- Request images at **display size × `PixelRatio.get()`** using CDN/API resize params. Never download a 4000px original for a 64px avatar.
- Formats: WebP/AVIF from the server, compressed PNG/WebP for bundled assets, SVG (`react-native-svg`) for simple vector illustrations, and lucide for icons.
- Caching: `cachePolicy="memory-disk"` for remote content. Use versioned or hashed URLs so caches invalidate correctly. Use `Image.prefetch` for images on the next screen (workout detail hero, onboarding).
- Use `priority="high"` only for above-the-fold hero images. Everything else stays default or `low`.
- Bundle 1x/2x/3x variants for raster assets. Keep each bundled asset small; anything large is remote.
- Lists: set `recyclingKey`, and keep thumbnails small.

## 8. Rendering Optimization

- Each component should re-render only when **its** data changes:
  - **Zustand:** always use selectors. Never destructure the whole store.
    ```ts
    // ❌ const { user, theme } = usePreferencesStore();
    // ✅ const theme = usePreferencesStore((s) => s.theme);
    //    const { a, b } = useStore(useShallow((s) => ({ a: s.a, b: s.b })));
    ```
  - **TanStack Query:** use `select` to subscribe to the slice a component needs. Rely on tracked properties; don't spread the whole query result into props.
  - **React Hook Form:** use `useWatch({ name })` / `Controller` for field-level subscriptions. Never call `watch()` at the form root to drive the UI.
  - **Context:** only for low-frequency values (theme) or one small group of components (`state-management.md` section 3). Split contexts by update frequency. Never put rapidly changing values in context.
- Keep state as local as possible. Lift it only as far as you need to.
- Don't create new objects, arrays or functions as props for memoized children on every render (styles, `data={[...]}`, `options={{}}`).
- Navigation: keep unfocused screens cheap. Use lazy tabs, and `freezeOnBlur` where screens subscribe to frequently changing data.
- Never use index keys or random keys. Keys must be stable IDs.
- Measure with the React DevTools Profiler ("Highlight updates") before and after optimizing.

## 9. Memoization Standards

- **React Compiler is enabled** (`experiments.reactCompiler` in `app.config.ts`). Don't add `useMemo` / `useCallback` / `memo` by hand except where the profiler shows a need. Keep components compiler-compatible: no mutating props or state, and follow the Rules of React.
- When a profile does show a need, or if the compiler is ever turned off, these are the valid cases:
  | Use               | When                                                                                                                                        |
  | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
  | `memo(Component)` | FlashList items, heavy subtrees with stable props, components under frequently updating parents                                             |
  | `useMemo`         | Expensive computation (sorting/aggregating large arrays, building Skia paths), or referential stability for memoized children / effect deps |
  | `useCallback`     | Callbacks passed to memoized children, FlashList `renderItem`, or effect/gesture dependencies                                               |
- Don't memoize cheap calculations, primitives, or callbacks passed to native elements (`Pressable onPress`) that aren't memoized.
- Memoization must have correct dependencies. Never silence `exhaustive-deps` to "fix" re-renders.
- Profile first, memoize second, and verify that render counts actually dropped.

## 10. Memory Management

- Clean up everything you start: subscriptions (`AppState`, `Keyboard`, notification listeners, Zustand `subscribe`), timers, intervals, `useFrameCallback`, running animations (`cancelAnimation`), and SQLite statements (`finalizeAsync`).
- TanStack Query handles request cancellation (pass `signal`). Set a reasonable `gcTime`, and don't keep huge infinite-query pages forever; use `maxPages` for long feeds.
- Never store large datasets (full workout history, images, base64 blobs) in Zustand or React state. Keep them in SQLite and query pages.
- No module-level caches that grow without limit. Bound them (LRU) or let Query/expo-image manage caching.
- Images: download at display size (section 7). Clear the expo-image memory cache on memory warnings if needed (`Image.clearMemoryCache()`).
- Avoid closures that retain large objects in long-lived callbacks, worklets or listeners.
- Check for leaks by navigating into and out of heavy screens 10+ times while watching memory in Xcode Instruments / Android Studio Profiler. Memory must return to baseline.

## 11. Startup Optimization

- Keep the root `_layout.tsx` and `AppProviders` minimal: providers, splash control and theme. No feature imports, no heavy libraries (Skia, charts), no data fetching beyond auth bootstrap.
- Embed fonts with the `expo-font` config plugin so they're available at launch, instead of loading them at runtime with `useFonts`.
- Bootstrap in parallel, then hide the splash:
  ```ts
  await Promise.all([restoreSession(), runMigrations(), hydratePreferences()]);
  await SplashScreen.hideAsync();
  ```
- Defer non-critical work until after the first screen is interactive: analytics init, prefetching, notification token registration, update checks, non-critical SQLite work.
- Keep SQLite migrations fast and incremental. Never seed large data on the startup path.
- Keep bundle size low:
  - Import named lucide icons. Never use `import * as Icons` or dynamic icon-name maps over the whole library.
  - Avoid large JSON/data imports. Load them from SQLite or the network.
  - Audit regularly with Expo Atlas: `EXPO_ATLAS=true npx expo export`. Any new dependency over ~100 KB must be justified.
- Hermes bytecode precompilation happens in release builds automatically. Don't disable it.
- Budget (release build, mid-range Android): splash to interactive home **< 2 s**. Track it on every release.

## 12. Battery Optimization

- No polling unless required. If you must poll, use TanStack Query `refetchInterval` with `refetchIntervalInBackground: false` (the default), and stop when the screen is unfocused.
- Pause work when not visible: infinite animations (shimmer, pulse), Skia animations, timers and video stop when the screen is unfocused (`useIsFocused`) or the app is backgrounded.
- Never keep JS intervals running for workout timers. Store timestamps and compute on render or resume (see `react-native-expo.md` section 8).
- Use local scheduled notifications (`expo-notifications`) for reminders, not background timers.
- Location, sensors and keep-awake are only active during an active session that needs them, and released immediately afterwards.
- Batch network requests and use caching (`staleTime`) to avoid redundant fetches on every focus. Prefer pull-to-refresh plus a sensible `staleTime` over aggressive refetching.
- Background sync uses `expo-background-task` with OS-managed scheduling. Never run custom background loops.

## 13. Animation Smoothness

- Frame budget: **16.6 ms** (60 Hz) / **8.3 ms** (120 Hz) per frame, across both the JS and UI threads.
- Every animation, gesture, transition and scroll must hold 60 fps on the reference low/mid-range Android device. Check this with the Perf Monitor (UI and JS FPS) in a release build.
- Common causes of jank, and their fixes:
  | Cause                                              | Fix                                                            |
  | -------------------------------------------------- | -------------------------------------------------------------- |
  | `setState` during animation/gesture                | Shared values on UI thread                                     |
  | Animating layout props                             | Animate `transform` / `opacity`                                |
  | Heavy screen mounting during navigation transition | Skeleton first, defer heavy content                            |
  | Large images decoding on scroll                    | Resized images, `recyclingKey`, placeholders                   |
  | Overdraw / many shadows & blurs                    | Fewer layers, flatten views, static images for complex visuals |
  | Re-rendering list on every item change             | Selectors, stable props, light items                           |
- Keep view hierarchies shallow. Remove wrapper `View`s that serve no layout purpose.
- Test with Reduce Motion both on and off, and on high-refresh-rate devices (springs must look right at 120 Hz).

## 14. Release Profiling

- **Never draw performance conclusions from dev mode.** Dev builds run unoptimized JS, with debug checks and no bytecode precompilation.
- Profile in release:
  ```bash
  npx expo run:ios --configuration Release
  npx expo run:android --variant release
  # or: eas build --profile preview
  ```
- Use these tools:
  | Goal                                                | Tool                                                                 |
  | --------------------------------------------------- | -------------------------------------------------------------------- |
  | Re-render analysis (dev only, relative comparisons) | React Native DevTools Profiler                                       |
  | FPS (UI + JS)                                       | Perf Monitor (dev menu) on release-like build                        |
  | CPU / memory / leaks (iOS)                          | Xcode Instruments (Time Profiler, Allocations, Leaks)                |
  | CPU / memory (Android)                              | Android Studio Profiler, Perfetto                                    |
  | JS CPU in release                                   | Hermes sampling profiler (`react-native-release-profiler`, if added) |
  | Android performance score / regressions             | Flashlight (`flashlight measure`)                                    |
  | Bundle size                                         | Expo Atlas                                                           |
- Track these metrics every release:
  | Metric                           | Target (mid-range Android, release)    |
  | -------------------------------- | -------------------------------------- |
  | Cold start → interactive home    | < 2 s                                  |
  | Scroll / animation FPS           | ≥ 58 fps sustained                     |
  | Screen transition to content     | < 300 ms (skeleton immediately)        |
  | JS bundle size                   | No unexplained growth > 5% per release |
  | Memory after 10× navigate in/out | Returns to baseline                    |
- A performance change is done only when there's a before/after measurement on a release build. Include the numbers in the PR description.
