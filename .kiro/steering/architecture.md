---
description: Architecture, layering and folder structure for the FitMyFeat Expo / React Native app
alwaysApply: true
---

# Architecture & Project Structure

Stack: Expo SDK 58 · Expo Router · RN 0.88 · React 19 · TypeScript 6 (strict) · NativeWind · TanStack Query · Zustand · Axios · Zod · React Hook Form · expo-sqlite · expo-secure-store · Reanimated/Skia.

## 1. Project Architecture

- Use Expo Router with file-based routing in `src/app/`. Don't set up React Navigation containers or stacks by hand.
- Use function components and hooks only. TypeScript `strict: true`. No `any` (use `unknown` and narrow). No `@ts-ignore` (use `@ts-expect-error` with a reason).
- Each kind of state has one owner:
  | State                                                | Owner                                  |
  | ---------------------------------------------------- | -------------------------------------- |
  | Server / remote data                                 | TanStack Query                         |
  | Global client state (session flags, preferences, UI) | Zustand                                |
  | Form state + validation                              | React Hook Form + Zod                  |
  | Persistent offline data                              | expo-sqlite (via `core/db`)            |
  | Secrets / tokens                                     | expo-secure-store (via `core/storage`) |
  | Local, ephemeral UI state                            | `useState` / `useReducer`              |
- Never copy Query data into Zustand. Never keep tokens in Zustand, AsyncStorage or MMKV.
- Validate everything from outside the app with Zod at the boundary: API responses, DB rows, deep-link params, env vars.

## 2. Feature-Based Structure

- Split the app into business features: `auth`, `onboarding`, `workouts`, `nutrition`, `progress`, `profile`, `notifications`, `subscription`.
- A feature owns everything for its domain: screens, components, hooks, API, store, schemas, types, constants and tests.
- Features are vertical slices. Deleting a feature folder (plus its routes) should remove that functionality with no leftovers elsewhere.
- Make a new feature when a domain has its own data, screens and rules. Don't make one for a single component.
- If a feature grows past ~40 files, split it into sub-features (`workouts/plans`, `workouts/session`), and give each one its own `index.ts`.

## 3. Folder Structure

```
fitmyfeat-mobile/
├── app.config.ts             # Expo config (reads env)
├── assets/                   # Icons, splash, fonts, images (Expo-managed)
├── src/
│   ├── app/                  # ROUTES ONLY — Expo Router
│   │   ├── _layout.tsx       # Root: <AppProviders>, fonts, splash
│   │   ├── +not-found.tsx
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx   # Auth guard (redirect if no session)
│   │       └── (tabs)/
│   │           ├── _layout.tsx
│   │           ├── index.tsx
│   │           └── workouts/
│   │               ├── index.tsx
│   │               └── [workoutId].tsx
│   │
│   ├── providers/            # Composition of global providers
│   │   ├── AppProviders.tsx  # SafeArea, GestureHandler, Query, BottomSheet, Theme
│   │   └── index.ts
│   │
│   ├── features/
│   │   └── workouts/
│   │       ├── screens/              # Full screens rendered by routes
│   │       │   └── WorkoutListScreen.tsx
│   │       ├── components/           # Feature-only UI
│   │       │   └── WorkoutCard.tsx
│   │       ├── hooks/                # Feature logic hooks
│   │       │   └── useWorkoutTimer.ts
│   │       ├── api/
│   │       │   ├── workouts.api.ts       # Raw HTTP functions
│   │       │   ├── workouts.keys.ts      # Query key factory
│   │       │   └── workouts.queries.ts   # useQuery / useMutation hooks
│   │       ├── store/
│   │       │   └── workouts.store.ts     # Zustand (only if needed)
│   │       ├── schemas/
│   │       │   └── workout.schema.ts     # Zod schemas (source of types)
│   │       ├── services/             # Pure business rules (no React, no I/O)
│   │       │   └── calories.service.ts
│   │       ├── types/
│   │       │   └── workout.types.ts
│   │       ├── constants.ts
│   │       ├── __tests__/
│   │       └── index.ts              # PUBLIC API of the feature
│   │
│   ├── core/                 # Infrastructure (app-wide, no UI)
│   │   ├── api/              # axios instance, interceptors, error mapping
│   │   ├── query/            # QueryClient config, persisters
│   │   ├── db/               # expo-sqlite client, migrations, repositories base
│   │   ├── storage/          # secure-store wrapper
│   │   ├── notifications/    # expo-notifications setup
│   │   ├── config/           # env.ts (Zod-validated EXPO_PUBLIC_* vars)
│   │   ├── errors/           # AppError types, error normalization
│   │   └── logger/
│   │
│   └── shared/               # Domain-agnostic, reusable building blocks
│       ├── components/
│       │   ├── ui/           # Button, Text, Input, Card, Badge, Avatar
│       │   ├── layout/       # Screen, Container, KeyboardAvoider
│       │   └── feedback/     # Loader, EmptyState, ErrorView, Toast
│       ├── hooks/            # useDebounce, useAppState, useRefreshOnFocus
│       ├── utils/            # date.ts, number.ts, string.ts (pure)
│       ├── constants/
│       ├── types/            # Generic types (Nullable, ApiResponse<T>)
│       └── theme/            # colors, spacing, typography tokens
├── global.css                # NativeWind entry
├── tailwind.config.ts
└── tsconfig.json
```

### File naming

| Kind                     | Convention                                     | Example                                    |
| ------------------------ | ---------------------------------------------- | ------------------------------------------ |
| Component / screen       | PascalCase `.tsx`                              | `WorkoutCard.tsx`, `WorkoutListScreen.tsx` |
| Hook                     | `useX.ts`                                      | `useWorkoutTimer.ts`                       |
| API / keys / queries     | `<domain>.api.ts`, `.keys.ts`, `.queries.ts`   | `workouts.queries.ts`                      |
| Store                    | `<domain>.store.ts`                            | `session.store.ts`                         |
| Schema / types / service | `<name>.schema.ts`, `.types.ts`, `.service.ts` | `workout.schema.ts`                        |
| Utility                  | lowercase topic                                | `date.ts`                                  |
| Test                     | `<file>.test.ts(x)` in `__tests__/`            | `calories.service.test.ts`                 |
| Route                    | kebab-case / `[param]` (Expo Router)           | `[workoutId].tsx`                          |

### Route rules

- A route file only reads params, then renders one screen from a feature:
  ```tsx
  // src/app/(app)/(tabs)/workouts/[workoutId].tsx
  import { useLocalSearchParams } from "expo-router";
  import { WorkoutDetailScreen } from "@/features/workouts";

  export default function WorkoutDetailRoute() {
    const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
    return <WorkoutDetailScreen workoutId={workoutId} />;
  }
  ```
- Never put components, hooks or utils inside `src/app/`, because every file there becomes a route.
- Auth guards and redirects live in group `_layout.tsx` files, never inside screens.

## 4. Separation of Concerns

| Layer                    | Does                                                   | Must NOT                                               |
| ------------------------ | ------------------------------------------------------ | ------------------------------------------------------ |
| `screens/`               | Compose hooks + components, handle loading/error/empty | Call axios/SQLite, contain business rules              |
| `components/`            | Render props, emit callbacks                           | Fetch data, read global stores directly (prefer props) |
| `hooks/`, `*.queries.ts` | Orchestrate data, side effects, derived state          | Render JSX                                             |
| `services/`              | Pure business rules (calories, streaks, BMI)           | Import React, axios, Expo modules                      |
| `api/`                   | HTTP I/O + Zod parsing                                 | Contain UI logic, hold state                           |
| `core/`                  | Wrap third-party SDKs and infrastructure               | Know about any feature                                 |

```tsx
// ❌ BAD — data access + business rule inside component
const { data } = useQuery({
  queryKey: ["w"],
  queryFn: () => axios.get("/workouts"),
});
const kcal = data.reduce(
  (s, w) => s + ((w.met * 3.5 * weight) / 200) * w.min,
  0,
);

// ✅ GOOD
const { data: workouts } = useWorkouts(); // api/workouts.queries.ts
const kcal = calculateTotalCalories(workouts, weight); // services/calories.service.ts
```

## 5. Single Responsibility

- One exported component per file. Split a file over ~200 lines, or one that has more than one reason to change.
- Screens orchestrate, components present. If a component calls more than 2 data hooks, it's probably a screen.
- One hook does one job. `useWorkouts` fetches. `useWorkoutTimer` keeps time. No `useWorkoutEverything`.
- `*.api.ts` holds request functions only. `*.queries.ts` holds React Query hooks only. `*.keys.ts` holds keys only.
- Zustand stores are small and per domain (`session.store.ts`, `preferences.store.ts`). Never one global store.

## 6. SOLID (apply when it improves maintainability)

- **S** — see section 5.
- **O** — extend through props and variants (`<Button variant="outline" size="sm" />`), not by adding `if (screen === 'x')` branches.
- **L** — wrappers keep the base contract: `ButtonProps extends PressableProps` and forward `...rest`.
- **I** — keep props narrow. Pass `title` and `duration`, not the whole `workout`, when that's all the component uses.
- **D** — features depend on `core/` wrappers (`secureStorage`, `apiClient`, `db`), never on `expo-secure-store`, `axios` or `expo-sqlite` directly. That keeps them swappable and mockable in tests.

## 7. DRY

- Each business rule has exactly one home: `features/<x>/services/`.
- Types come from schemas: `export type Workout = z.infer<typeof workoutSchema>`. Never redeclare a type by hand.
- Each feature has one query-key factory:
  ```ts
  export const workoutKeys = {
    all: ["workouts"] as const,
    list: (filters: WorkoutFilters) =>
      [...workoutKeys.all, "list", filters] as const,
    detail: (id: string) => [...workoutKeys.all, "detail", id] as const,
  };
  ```
- Before creating a component, hook or util, search `shared/` and the feature first.
- Rule of three: abstract UI or helpers on the third repetition. Business rules are the exception and get centralized immediately.

## 8. KISS

- Pick the simplest correct solution. No speculative layers, generic repositories or "future-proof" abstractions.
- Don't add a dependency when Expo, RN or the current stack already covers the need. Any new dependency must be justified.
- Use plain functions and hooks. No classes, HOCs or render props unless a library requires them.
- Use `useMemo`/`useCallback`/`memo` only for list items, Reanimated/Skia, or measured hot paths.

## 9. Dependency Direction

Layers, highest to lowest. A layer may import only from layers **below** it:

```
src/app  →  src/providers  →  src/features  →  src/core  →  src/shared
```

| From \ To | app | providers | features                              | core | shared                     |
| --------- | --- | --------- | ------------------------------------- | ---- | -------------------------- |
| app       | —   | ✅        | ✅ (via `index.ts`)                   | ✅   | ✅                         |
| providers | ❌  | —         | ✅ (via `index.ts`)                   | ✅   | ✅                         |
| features  | ❌  | ❌        | ⚠️ other features via `index.ts` only | ✅   | ✅                         |
| core      | ❌  | ❌        | ❌                                    | —    | ✅ (`utils`, `types` only) |
| shared    | ❌  | ❌        | ❌                                    | ❌   | —                          |

- **Cross-feature:** import only from another feature's `index.ts`. Never import its internals.
- **No cycles:** if A needs B and B needs A, move the shared code to `shared/` (if it's generic) or compose both in a screen or route.
- `shared/` has zero domain knowledge. No "workout" or "meal" words in it.
- Enforce with ESLint (`import/no-cycle` + `no-restricted-imports`; see the absolute-imports rule).

## 10. Shared Components

- Location: `src/shared/components/{ui,layout,feedback}/`.
- They are pure and domain-agnostic: no API calls, no feature imports, no store access. All behaviour comes in through props.
- Each one accepts `className` (NativeWind), forwards native props, and has accessible defaults (`accessibilityRole`, `accessibilityLabel`).
- Promote a component from a feature to `shared/` only when a **second** feature needs it, and remove its domain naming when you do.
- Standard primitives: `FlashList` (lists), `expo-image` (images), `lucide-react-native` (icons), `@gorhom/bottom-sheet` (sheets). Don't use alternatives.

## 11. Shared Utilities

- Location: `src/shared/utils/`, one topic per file (`date.ts`, `number.ts`, `string.ts`, `array.ts`).
- Pure functions only: no React, no I/O, no Expo modules, no global state. Code with side effects goes in `core/` or a hook.
- Feature-specific helpers stay in the feature (`services/` or `utils/`) until a second feature needs them.
- Fully typed with explicit return types and unit-tested with Jest.

## 12. Barrel Exports

- **Required:** `src/features/<feature>/index.ts`, the feature's only public API. Export only what routes, providers or other features use.
- **Allowed:** `src/shared/components/ui/index.ts`, `src/shared/utils/index.ts`, `src/shared/hooks/index.ts`, `src/providers/index.ts`.
- **Forbidden:** barrels in `src/app/`, in a feature's internal subfolders (`components/index.ts`), and `export *` re-exports. Barrel names must stay explicit for tree-shaking and cycle safety.
- Use named exports everywhere. Default exports are only for route files in `src/app/`, which Expo Router requires.
- A module never imports its own barrel. Inside a feature, use relative paths.

```ts
// src/features/workouts/index.ts
export { WorkoutListScreen } from "./screens/WorkoutListScreen";
export { WorkoutDetailScreen } from "./screens/WorkoutDetailScreen";
export { useWorkouts } from "./api/workouts.queries";
export type { Workout } from "./types/workout.types";
```
