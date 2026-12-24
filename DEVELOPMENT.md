# Development

## Architecture snapshot

Expo SDK 58 app. Routes are files in `src/app`. Providers compose gesture handling, safe area, TanStack Query, the theme, and bottom sheets. Features are vertical slices under `src/features`. Infrastructure is under `src/core`. Shared UI and theme live under `src/shared`.

State ownership today:

- Server data: TanStack Query client is configured. No feature queries yet.
- Client preferences: `usePreferencesStore` (theme), persisted with expo-sqlite kv-store.
- Secrets: no session store yet. `src/core/storage` only exposes `kvStorage`.

Dependency direction: `app` → `providers` → `features` → `core` → `shared`.

Theme colors are semantic tokens (`primary`, `muted`, `destructive`, `background`, `foreground`) applied as CSS variables. Tailwind keeps the default spacing scale. Radius is `sm` / `md` / `lg` / `xl`. Third-party `className` support is registered in `src/shared/theme/interop.ts`. The first render uses the default theme so web hydration matches; the saved preference applies after mount.

## Feature status

| Feature | Status | Notes |
| --- | --- | --- |
| auth | in progress | `/login` and `/register` render empty screens. No session and no auth guard. |
| onboarding | planned | Folder and empty public barrel only. |
| workouts | in progress | List and detail routes exist. Detail checks `workoutId` with Zod. No API or data. |
| nutrition | planned | Folder and empty public barrel only. |
| progress | planned | Folder and empty public barrel only. |
| profile | planned | Folder and empty public barrel only. |
| notifications | planned | Folder and empty public barrel only. |
| subscription | planned | Folder and empty public barrel only. |
| preferences | in progress | Theme preference store, used by `ThemeProvider`. |

## Data & versions

- SQLite `user_version`: none. No migrations.
- Persisted Zustand: `preferences` version 1 (theme only).
- API version: none.
- Runtime: Expo SDK 58, React Native 0.88, React 19.

## Dependencies & environment

- Added `clsx` and `tailwind-merge` for `cn`.
- No env vars yet.
- `@sentry/react-native` is listed in `app.config.ts` plugins but is not installed.

## Backend dependencies

None. No API client or endpoints.

## Tech debt & known issues

- Expo config does not load until `@sentry/react-native` is installed or removed from `plugins`.
- `(app)/_layout.tsx` does not redirect signed-out users. There is no session.
- Auth and workout screens are shells. They do not fetch or submit anything.
- `src/core/api`, `db`, `errors`, `logger`, `notifications`, and `config` are empty modules.
- Custom font files are not loaded. `Text` uses weight utilities (`font-bold`, `font-semibold`) until a real font family is embedded with `expo-font`.
- Query focus is wired to `AppState`. Network online state is not wired (`expo-network` is not installed).
- ESLint is not configured, so `pnpm lint` cannot run. Layer import rules from `absolute-imports` are not enforced yet.

## Development log

### 2026-12-08 — docs: Tailwind-config-first rule

- **Type:** docs
- **Summary:** Added a Cursor and Kiro rule that new visual values go into the theme tokens and `tailwind.config.ts` before any component uses them. Older rules that still named `tailwind.config.js` and a light/dark token map were updated to match.
- **Areas:** `.cursor/rules/tailwind-config.md`, `.kiro/steering/tailwind-config.md`, `.cursor/rules/ui-design-system.md`, `.cursor/rules/architecture.md`, `.cursor/rules/coding-standards.md`, `.cursor/rules/ai-development.md`, and the matching `.kiro/steering/` files
- **Architecture impact:** None. Styling still comes from `tailwind.config.ts` and `src/shared/theme/`.
- **Decisions & assumptions:** Same text in both rule folders. Spacing stays on Tailwind's default scale, so a new spacing token is not the default path.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-08 — fix: align theme and Tailwind with the design system

- **Type:** fix
- **Summary:** Removed the parallel spacing scale, renamed color tokens to the design-system names, and stopped referencing Manrope files that are not in the app. Shared `Text` is exported. Web theme rendering stays on the default theme until mount so server and client markup match.
- **Areas:** `tailwind.config.ts`, `src/shared/theme/**`, `src/shared/components/**`, `src/providers/**`, `src/core/query/client.ts`
- **Architecture impact:** Spacing and control sizes use Tailwind's default scale. `className` for `expo-image`, gesture root, and safe area is registered once in `interop.ts`.
- **Decisions & assumptions:** Kept the four named themes (neon, light, midnight, crimson). Did not add an auth guard or a home feature. Did not install ESLint or a font package.
- **Verification:** typecheck ✅ · lint ⚠️ no ESLint config · jest not run · iOS/Android/web device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Add `eslint-config-expo` and the import layer rules. Embed a font with `expo-font` before switching `font-bold` to a dedicated family.

### 2026-12-08 — arch: project folder structure

- **Type:** arch
- **Summary:** Replaced the Expo starter with the feature/core/shared route layout. Root layout mounts `AppProviders`. Auth and workout routes render shell screens only.
- **Areas:** `src/app/**`, `src/features/**`, `src/core/**`, `src/shared/**`, `src/providers/**`, `app.config.ts`, `tailwind.config.ts`, `metro.config.js`
- **Architecture impact:** `app.json` moved to `app.config.ts`. NativeWind, the theme, and the Query client are wired. Domain modules are not implemented.
- **Decisions & assumptions:** No auth guard until a real session exists. Home tab renders `Screen` directly because there is no home feature. Kept the existing Sentry plugin even though the package is missing.
- **Verification:** typecheck ✅ · lint ❌ blocked by the missing Sentry plugin · jest not run · iOS/Android device ⚠️ not run
- **Release impact:** Native build required if Sentry or other native plugins change. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Install or remove `@sentry/react-native`. Add the session guard when auth exists. Fill feature layers only when each feature is built.
