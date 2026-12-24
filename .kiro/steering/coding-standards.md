---
description: Coding standards for TypeScript, React components, hooks, async code and error handling in the FitMyFeat app
globs: **/*.{ts,tsx}
alwaysApply: false
---

# Coding Standards

File/folder naming and placement are defined in `architecture.mdc`; imports in `absolute-imports.mdc`.

## 1. TypeScript Strict Mode

- Required `tsconfig.json` flags:
  ```jsonc
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "noImplicitOverride": true,
  "noFallthroughCasesInSwitch": true
  ```
- No `any`, explicit or implicit. Use `unknown` and narrow it with Zod, type guards or `instanceof`.
- No non-null assertions (`value!`). Handle `undefined` explicitly.
- No `as` casts to silence errors. `as const` is allowed, and so is `as` right after a runtime check.
- Use `@ts-expect-error` with a reason, never `@ts-ignore`.
- Derive types instead of duplicating them: `z.infer`, `ReturnType`, `Parameters`, `ComponentProps<typeof X>`.
- Exported functions and hooks get explicit return types. Local values and callbacks can rely on inference.
- Prefer `type` for props, unions and compositions, and `interface` only when declaration merging is needed. Pick one per file and stay consistent.
- Use `as const` objects and union types instead of `enum`:
  ```ts
  export const WORKOUT_STATUS = {
    DRAFT: "draft",
    ACTIVE: "active",
    DONE: "done",
  } as const;
  export type WorkoutStatus =
    (typeof WORKOUT_STATUS)[keyof typeof WORKOUT_STATUS];
  ```
- Model state with discriminated unions, not loose optional flags:
  ```ts
  // ❌ { loading?: boolean; error?: string; data?: Workout }
  // ✅
  type SessionState =
    | { status: "idle" }
    | { status: "running"; startedAt: number }
    | { status: "finished"; durationSec: number };
  ```
- Handle every union case with a `switch` that ends in an exhaustive check (`const _exhaustive: never = value`).

## 2. Naming Conventions

| Thing                     | Convention                              | Example                                |
| ------------------------- | --------------------------------------- | -------------------------------------- |
| Variables, functions      | camelCase, descriptive                  | `dailyCalorieGoal`, `calculateBmi()`   |
| Booleans                  | `is/has/should/can` prefix              | `isLoading`, `hasCompletedOnboarding`  |
| Components, types         | PascalCase, no `I`/`T` prefix           | `WorkoutCard`, `WorkoutCardProps`      |
| Props type                | `<Component>Props`                      | `ButtonProps`                          |
| Event props               | `on<Event>`                             | `onPress`, `onWorkoutComplete`         |
| Event handlers (internal) | `handle<Event>`                         | `handleSubmit`, `handleDeletePress`    |
| Hooks                     | `use<Thing>`                            | `useWorkoutTimer`                      |
| Query hooks               | `use<Resource>` / `use<Verb><Resource>` | `useWorkouts`, `useCreateWorkout`      |
| Zustand stores            | `use<Domain>Store`                      | `useSessionStore`                      |
| Zod schemas               | camelCase + `Schema`                    | `workoutSchema`                        |
| Module-level constants    | SCREAMING_SNAKE_CASE                    | `MAX_REPS`, `QUERY_STALE_TIME_MS`      |
| Units in names            | suffix the unit                         | `durationSec`, `weightKg`, `timeoutMs` |

- Don't abbreviate (`btn`, `usr`, `cfg`, `tmp`, `data2`). Domain abbreviations are fine: `bmi`, `kcal`, `id`, `url`.
- Function names start with a verb (`fetchWorkouts`, `formatDuration`). Value names are nouns.
- Collections are plural (`workouts`), single items are singular (`workout`). Maps are named `xById`.

## 3. Component Standards

- Use function declarations with typed props. Don't use `React.FC`.
  ```tsx
  type WorkoutCardProps = {
    title: string;
    durationMin: number;
    onPress: () => void;
  };

  export function WorkoutCard({
    title,
    durationMin,
    onPress,
  }: WorkoutCardProps) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        className="rounded-2xl bg-card p-4"
      >
        <Text className="text-lg font-semibold">{title}</Text>
      </Pressable>
    );
  }
  ```
- React 19: `ref` is a normal prop. Don't use `forwardRef` in new code.
- Use named exports. Default exports are only for route files.
- Keep component bodies in this order: hooks, derived values, handlers, early returns, JSX.
- Render each screen state explicitly: loading, error, empty, success. Never assume data exists.
- Keep JSX declarative. Move complex conditions into named variables, or into small subcomponents.
  ```tsx
  // ❌ {a && !b && (c || d) ? <X/> : null}
  // ✅ const canStartWorkout = isReady && !isPaused && (hasPlan || isFreeMode);
  ```
- Don't define components inside other components. Don't create inline objects or functions in `FlashList` `renderItem`; memoize the item component instead.
- List `key` values come from stable IDs, never from array indexes.
- Avoid passing more than ~5 props into a component. Group related props, or pass `children` instead.
- Avoid boolean prop explosions (`isPrimary`, `isSmall`, `isOutline`). Use variant props instead: `variant="outline" size="sm"`.
- Style with NativeWind `className` and theme tokens. Use inline `style` only for dynamic or animated values.
- Interactive elements need `accessibilityRole` and `accessibilityLabel`, and their touch target must be at least 44×44.

## 4. Custom Hooks

- Move logic into a hook when it uses state or effects and is reused, or when it makes a component hard to read.
- One hook, one purpose. Return an object with named fields (`{ elapsedSec, start, pause }`) rather than a tuple, unless there are exactly two values in the `useState` style.
- Hooks never return JSX.
- Effects:
  - Only use `useEffect` to sync with external systems (subscriptions, timers, native APIs). Derive values during render, don't sync them into state.
  - Always clean up subscriptions, listeners and timers.
  - Never fetch data in `useEffect`. Use TanStack Query.
- `useMemo`, `useCallback` and `memo` are only for list items, Reanimated/Skia, or values passed to memoized children. Don't wrap everything.
- Respect the Rules of Hooks: no conditional hooks, no hooks in loops. Keep `react-hooks/exhaustive-deps` on, and don't disable it inline without a comment explaining why.
- Reanimated worklet logic lives in hooks or functions marked with `'worklet'`. Don't capture large JS objects in worklets.

## 5. Code Readability

- Code should read top to bottom without needing comments. Use clear names and short functions.
- Functions over ~40 lines, or with more than 3 levels of nesting, should be split. Use early returns instead of nested `if`s.
- A function takes at most 3 positional parameters. Beyond that, take a single options object.
- Don't nest ternaries. Use early returns, a lookup map or a `switch`.
- Use lookup maps instead of long `if`/`switch` chains when mapping values:
  ```ts
  const STATUS_LABEL: Record<WorkoutStatus, string> = {
    draft: "Draft",
    active: "In progress",
    done: "Completed",
  };
  ```
- Prefer immutable updates (`map`, `filter`, spread) over mutating arrays and objects. Avoid `let` when `const` works.
- Prettier formats the code. Don't argue with it or format by hand.

## 6. No Duplicate Implementations

- Search before you create. Check the feature, then `src/shared/`, then `src/core/`, then existing dependencies.
- Use the libraries already in the stack instead of writing your own:
  | Need                    | Use                                                               |
  | ----------------------- | ----------------------------------------------------------------- |
  | Data fetching / caching | TanStack Query (no custom fetch hooks)                            |
  | Validation              | Zod (no hand-written validators)                                  |
  | Forms                   | React Hook Form + `@hookform/resolvers/zod`                       |
  | Global state            | Zustand                                                           |
  | HTTP                    | `core/api` axios instance (never a new axios instance or `fetch`) |
  | Secure storage          | `core/storage` wrapper                                            |
  | Icons / images / lists  | lucide-react-native / expo-image / FlashList                      |
- Don't create a second `Button`, `formatDate` or API client "just for this screen". Extend the existing one with a variant or option.

## 7. No Magic Values

- Use no unexplained literals in logic. Name them:
  ```ts
  // ❌ if (reps > 50) ...  setTimeout(fn, 30000)
  // ✅
  const MAX_REPS_PER_SET = 50;
  const REST_TIMER_MS = 30_000;
  ```
- Where constants live:
  | Kind                                  | Location                                                                        |
  | ------------------------------------- | ------------------------------------------------------------------------------- |
  | Feature-specific                      | `features/<x>/constants.ts`                                                     |
  | App-wide                              | `shared/constants/`                                                             |
  | Colors, spacing, fonts, radii         | `tailwind.config.ts` + `shared/theme` (never raw hex or px in components). New values follow `tailwind-config.md`. |
  | Env / API URLs / keys                 | `core/config/env.ts` (Zod-validated `EXPO_PUBLIC_*`)                            |
  | Query timings (`staleTime`, `gcTime`) | `core/query` constants                                                          |
  | Storage keys, query keys              | One constants file / key factory per domain                                     |
- Use typed routes (`href="/workouts/[workoutId]"` with params) instead of string-built paths.
- `0`, `1`, `-1`, `''` and `[]` are fine when their meaning is obvious.
- No hardcoded user-facing strings scattered in logic. Keep copy in components or a central strings module, ready for i18n.

## 8. No Dead Code

- Remove unused imports, variables, parameters, functions, components, styles, files and dependencies.
- No commented-out code. Git keeps history.
- No `console.log` in committed code. Use `core/logger`, which is silenced in production.
- `TODO` must reference a ticket: `// TODO(FMF-123): replace with server-side pagination`.
- Unused parameters that are required by a signature get an `_` prefix (`_event`).
- `expo lint` and `tsc --noEmit` must pass with zero warnings before finishing a task.

## 9. No Unnecessary Abstractions

- Abstract only when there is a real, present need: the third repetition, a shared business rule, or a third-party wrapper in `core/`.
- Don't write generic "base" components, factories, repositories or HOCs "for later".
- Don't wrap a library just to rename its API. Wrapping in `core/` is for swapping, mocking or adding behaviour (auth headers, error mapping).
- Don't use generics unless at least two concrete types use them.
- Don't add config options that nothing uses. YAGNI.
- Inline a one-off helper used in one place unless it has a name worth reading.

## 10. Comment Standards

- Comment **why**, not **what**: business rules, platform quirks, workarounds, non-obvious performance choices.
  ```ts
  // ❌ // increment counter
  // ✅ // Android kills timers in background; persist start time and recompute elapsed on resume.
  ```
- Use JSDoc on exported shared utils, hooks and services when the signature alone doesn't explain the behaviour (units, edge cases, throws).
- Link to sources for formulas and specs: `// MET formula: https://...`.
- Delete comments that go out of date, and update comments when you change the code they describe.
- No commented-out code, no decorative banners, no author or date tags.

## 11. Async/Await Standards

- Use `async`/`await`, not `.then()`/`.catch()` chains.
- No floating promises. Either `await` a promise or explicitly mark fire-and-forget with `void doThing()`.
- Run independent work in parallel with `Promise.all`. Use `Promise.allSettled` when partial failure is acceptable.
- Never `await` inside loops when the iterations are independent.
- Server state goes through TanStack Query. Pass the provided `signal` to axios for cancellation:
  ```ts
  export const getWorkouts = async ({
    signal,
  }: {
    signal?: AbortSignal;
  }): Promise<Workout[]> => {
    const { data } = await apiClient.get("/workouts", { signal });
    return workoutListSchema.parse(data);
  };
  useQuery({
    queryKey: workoutKeys.all,
    queryFn: ({ signal }) => getWorkouts({ signal }),
  });
  ```
- Mutations use `useMutation` with `onSuccess` invalidation or optimistic updates, never manual refetch calls.
- `useEffect` callbacks are never `async`. Define the async function inside the effect and guard against setting state after unmount.
- Debounce user-triggered requests (search) with `useDebounce`. Disable submit buttons while `isPending`.

## 12. Error Handling

- Never swallow errors. An empty `catch {}`, or a catch that only logs and continues, is forbidden unless a comment explains why.
- Catch variables are `unknown`. Normalize them with `toAppError(error)` from `core/errors` before using them:
  ```ts
  try {
    await secureStorage.set(TOKEN_KEY, token);
  } catch (error) {
    const appError = toAppError(error);
    logger.error("Failed to persist token", appError);
    throw appError;
  }
  ```
- Each layer has one job:
  | Layer                  | Responsibility                                                                                                                        |
  | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
  | `core/api` interceptor | Map HTTP/network errors to typed `AppError` (`NETWORK`, `UNAUTHORIZED`, `VALIDATION`, `SERVER`, `UNKNOWN`); handle 401 refresh/logout |
  | `api/` functions       | Let errors propagate; `schema.parse` throws on bad payloads                                                                           |
  | Query/mutation hooks   | Surface `error` state; global `QueryCache`/`MutationCache` `onError` for toasts/logging                                               |
  | Screens                | Render `ErrorView` with retry; show user-friendly message, never raw error text                                                       |
  | Routes                 | Export Expo Router `ErrorBoundary` for unexpected render crashes                                                                      |
- Use `schema.safeParse` for user input and recoverable cases. Use `schema.parse` at API boundaries, where bad data is a bug.
- Show users messages that are friendly and actionable. Log technical details through `core/logger`, never in the UI.
- Never log tokens, passwords or personal health data.
- Throw only `Error` or `AppError` instances, never strings or plain objects.
- Retry only idempotent requests, through TanStack Query's `retry`. Never retry on `4xx` errors.
