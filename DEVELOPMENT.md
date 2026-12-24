# Development

## Architecture snapshot

Expo SDK 58 app. Routes are files in `src/app`. Providers compose gesture handling, safe area, TanStack Query, the theme, and bottom sheets. Features are vertical slices under `src/features`. Infrastructure is under `src/core`. Shared UI and theme live under `src/shared`.

State ownership today:

- Server data: TanStack Query client is configured. No feature queries yet.
- Client preferences: `usePreferencesStore` (theme), persisted with expo-sqlite kv-store.
- Secrets: refresh token in SecureStore through `secureStorage`, access token in memory (`src/core/auth/tokens.ts`). No session store yet.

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
- API version: `v1` (`src/core/config/env.ts`).
- Runtime: Expo SDK 58, React Native 0.88, React 19.

## Dependencies & environment

- Added `clsx` and `tailwind-merge` for `cn`.
- Env vars: `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_API_URL`. Copy `.env.example` to `.env.local`.
- `@sentry/react-native` is listed in `app.config.ts` plugins but is not installed.

## Backend dependencies

- `dolphin-backend` `POST /v1/auth/refresh`, used by the API client.

## Tech debt & known issues

- Expo config does not load until `@sentry/react-native` is installed or removed from `plugins`.
- `(app)/_layout.tsx` does not redirect signed-out users. There is no session.
- Auth and workout screens are shells. They do not fetch or submit anything.
- `src/core/db`, `logger` and `notifications` are empty modules.
- Custom font files are not loaded. `Text` uses weight utilities (`font-bold`, `font-semibold`) until a real font family is embedded with `expo-font`.
- Query focus is wired to `AppState`. Network online state is not wired (`expo-network` is not installed).
- ESLint must stay on version 9. `eslint-config-expo` 58 crashes on ESLint 10.

## Development log

### 2026-12-24 — refactor: fetchers and hooks folders in features

- **Type:** refactor, docs
- **Summary:** Each feature now uses `fetchers/` (URLs, requests, query keys) and `hooks/` (one hook per file) instead of `api/`. Components call hooks only.
- **Areas:** `src/features/*/fetchers/`, `eslint.config.js`, `architecture.md`, `api-data.md` and rules that named the old files
- **Architecture impact:** component → hook → fetcher → `apiClient`, enforced by lint.
- **Decisions & assumptions:** Fetchers take typed arguments, not `queryKey`. Hooks return the full query result.
- **Verification:** `pnpm run check` ✅ · deliberate violations caught ✅
- **Release impact:** JS only.
- **Follow-ups:** None. No feature has a fetcher yet; login will be the first.

### 2026-12-24 — refactor(api): replace Axios with fetch

- **Type:** refactor, fix
- **Summary:** `apiClient` now uses the built-in `fetch`, and `axios` is removed. Its public methods are unchanged. Fixed the TanStack Query retry rule, which looked for Axios errors and so would have retried 403 and 404 replies.
- **Areas:** `src/core/{api,auth,errors,query}/**`, `package.json`, `.claude/rules/**`
- **Architecture impact:** No interceptors. `http.ts` sends one request, `client.ts` adds login handling.
- **Decisions & assumptions:** The user chose fetch over Axios. Upload progress isn't available with fetch.
- **Verification:** `pnpm run check` ✅ · real backend, device and real file upload ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-24 — feat(api): typed request methods on the API client

- **Type:** feat, fix
- **Summary:** `apiClient` now has typed `get`, `post`, `put`, `patch` and `delete` that check the response with a Zod schema. Fixed file uploads being sent as JSON, and empty 204 replies being treated as errors.
- **Areas:** `src/core/api/**`, `src/core/auth/{tokens,refresh}.ts`, `api-data.md`, `coding-standards.md`
- **Architecture impact:** Features pass a `schema` and get data back, not an Axios response. Server time is tracked in `serverClock.ts`.
- **Decisions & assumptions:** Toasts and redirects stay out of the client; screens handle them.
- **Verification:** `pnpm run check` ✅ · real backend, device and real file upload ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-24 — chore: enforce and shorten the AI rules

- **Type:** chore, docs
- **Summary:** Set up ESLint and Prettier with one `pnpm run check` command. Moved rules for work that hasn't started to `docs/rules-later/`, added short everyday rules, and made the git rules fit one developer.
- **Areas:** `.claude/rules/**`, `docs/rules-later/**`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `package.json`, formatting across `src/**`
- **Architecture impact:** Layer and feature import rules are now enforced by lint.
- **Decisions & assumptions:** ESLint went from 10 to 9, because Expo's config crashes on 10. New dev packages: `eslint-config-expo`, `eslint-config-prettier`, `prettier-plugin-tailwindcss`.
- **Verification:** `pnpm run check` ✅ · deliberate violations caught ✅ · device ⚠️ not run
- **Release impact:** JS only. No new env var.
- **Follow-ups:** Remove the 73 empty `.gitkeep` files.

### 2026-12-24 — build: name the app FitMyFeat

- **Type:** build
- **Summary:** Changed the app name to `FitMyFeat`, and the slug and link scheme from `dolphin` to `fitmyfeat`. Added `CLAUDE.md`, which imports `AGENTS.md` so Claude Code loads it.
- **Areas:** `app.config.ts`, `CLAUDE.md`
- **Architecture impact:** None.
- **Decisions & assumptions:** The user chose the name. The project folder keeps its name.
- **Verification:** `expo config` ✅ · typecheck ✅ · device ⚠️ not run
- **Release impact:** Native build required (name and scheme).
- **Follow-ups:** The bundle ID and Android package are not set yet.

### 2026-12-24 — docs: second rules audit, fix failed token save

- **Type:** docs, fix
- **Summary:** Updated rules that no longer matched the code or the user's decisions (phones only, several languages, email links open the app, personal vs gym timezone). A refreshed token that can't be stored now ends the session.
- **Areas:** `.claude/rules/**`, `src/core/auth/refresh.ts`, `src/core/api/__tests__/client.test.ts`
- **Architecture impact:** None.
- **Decisions & assumptions:** Web config from the template was left in place.
- **Verification:** typecheck ✅ · jest ✅ (42) · rule references checked by script ✅ · real backend and device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-24 — docs: state management rule

- **Type:** docs
- **Summary:** Added `.claude/rules/state-management.md`: what is global (Zustand), what is local, and how to avoid prop drilling. `architecture.md` no longer tells feature components to always prefer props.
- **Areas:** `.claude/rules/state-management.md`, `architecture.md`, `api-data.md`, `ai-development.md`
- **Architecture impact:** Feature components may read query hooks or stores directly when it avoids drilling. Shared components stay props-only.
- **Decisions & assumptions:** State is local by default.
- **Verification:** Not a code change. Tests not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-24 — feat(auth): backend connection, errors and token storage

- **Type:** feat
- **Summary:** Added the API client for `dolphin-backend`, normalized errors, and token storage with one shared refresh. No screens use it yet.
- **Areas:** `src/core/{config,errors,storage,auth,api}/**`, `.env.example`, `jest.env.js`, `jest.config.js`, `tsconfig.json`
- **Architecture impact:** New `src/core/auth`. Features call `apiClient`, which attaches the token, refreshes it, unwraps `data` and rejects with `AppError`.
- **Decisions & assumptions:** Phones only, no web. In development `localhost` becomes the Metro host's address. The refresh timeout is 4 s, to stay inside the backend's 10 s window for a repeated refresh token.
- **Verification:** typecheck ✅ · jest ✅ (41, fake network) · lint ⚠️ no config · real backend ⚠️ not run · device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. New env vars: `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_API_URL`.
- **Follow-ups:** Session manager and route guard, then the login and register screens. Email links must open the app. Several languages are planned.

### 2026-12-24 — docs: align AI rules with the real backends

- **Type:** docs
- **Summary:** Corrected the rules against `dolphin-backend` (login API) and `fitmyfeat-backend` (money, roles), and removed contradictions between rules.
- **Areas:** `.claude/rules/**`, `.gitignore`
- **Architecture impact:** Rules only. `errorMessages.ts` and `applyServerErrors.ts` are now planned in `src/core/errors/`, because `shared/` can't import `core/`. Personal data and gym data get separate SQLite files.
- **Decisions & assumptions:** Money is rupees with at most 2 decimals (confirmed by the user). Gym features are future goals and must not be built unprompted. The two backends get connected later. An owner has one gym.
- **Verification:** The changed Zod, money and ESLint snippets were run in a scratch folder ✅ · section references checked ✅ · the submit-handler sample was not run ⚠️ · backends read, not run ⚠️ · typecheck not run (no code change)
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Decide where the verify-email and reset-password links open. `dolphin-backend` needs an account-deletion endpoint before store release. PR approval rules in `git-deploy.md` assume a team.

### 2026-12-24 — docs: push notifications rule

- **Type:** docs
- **Summary:** Added `.claude/rules/push-notifications.md` for the whole push flow. It covers asking for permission in context (never on first launch), Android channels at startup, registering and refreshing the token, the foreground handler, payload validation and the tenant check, one root observer for cold and warm taps, and cleanup on logout. It loads for `src/core/notifications/**`, `src/features/notifications/**`, `src/features/auth/**`, the root layout, `src/providers/**` and `app.config.ts`.
- **Areas:** `.claude/rules/push-notifications.md`, `.claude/rules/ai-development.md` (rule map row and section 9 checklist item)
- **Architecture impact:** None yet. Plans `core/notifications` (channels, handler, permissions, token, payload) and `features/notifications` hooks and screens. Both modules are still `export {}`.
- **Decisions & assumptions:** No silent or background pushes. The token record is per install and per user, not per tenant. Logout removes the server record before revoking the session, and never calls `unregisterForNotificationsAsync()`.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** ADR on Expo push token vs native device token. Add the `expo-notifications` plugin and `extra.eas.projectId` to `app.config.ts` (native build). Create `assets/images/notification-icon.png`. Confirm the `/me/devices` contract with the backend.

### 2026-12-24 — docs: forms rule

- **Type:** docs
- **Summary:** Added `.claude/rules/forms.md` as the one place for form rules. It covers Zod schemas as the source of form types, error messages as i18n keys, where errors appear, submit and disabled states, double-submit prevention with a reused idempotency key, keyboard chaining and scroll-to-error, and mapping server `fieldErrors` with `applyServerErrors`. It loads for `src/**/*.tsx`, schema files and `src/shared/components/form/**`.
- **Areas:** `.claude/rules/forms.md`, `.claude/rules/ui-design-system.md` (section 12 Zod-message wording), `.claude/rules/ai-development.md` (rule map row and section 9 Forms item)
- **Architecture impact:** None yet. Plans `src/shared/components/form/` (`FormField`, `FormInput`, `FormSelect`, `FormErrorSummary`) and `src/shared/utils/form/applyServerErrors.ts`. None of these exist yet.
- **Decisions & assumptions:** We show our own translated schema messages, never Zod's defaults. This settles the conflict between the two lines in `ui-design-system.md`. The submit button stays enabled when the form is invalid.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Build the `shared/components/form` primitives and `KeyboardAvoider` before the first real form. Propose `expo-crypto` before the first idempotent form, and `react-native-keyboard-controller` before the first long form.

### 2026-12-24 — docs: app store and privacy compliance rule

- **Type:** docs
- **Summary:** Added `.claude/rules/app-store-compliance.md`. It covers in-app and web account deletion, a single data inventory that feeds the privacy manifest, App Privacy and Data safety, asking for permissions in context, when payments must use IAP / Play Billing, HealthKit / Health Connect, and App Review readiness. It loads for `app.config.ts`, `eas.json`, `package.json`, the account, payment and health features, and `docs/privacy/**`.
- **Areas:** `.claude/rules/app-store-compliance.md`, `.claude/rules/ai-development.md` (rule map row and section 9 checklist item), `.claude/rules/git-deploy.md` (PR template privacy line and release checklist)
- **Architecture impact:** None yet. Plans `docs/privacy/data-inventory.md`, a `profile/delete-account` route and an ADR in `docs/adr/` for the owner plan. None of these exist yet.
- **Decisions & assumptions:** Gym memberships and other real-world services use external payment. The owner SaaS plan needs an ADR before `subscription` shows any price. The rule's Sentry line was corrected: Sentry is in neither `package.json` nor `app.config.ts`.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Create `docs/privacy/data-inventory.md` before the first collected field ships. Write the owner-plan payment ADR. The Sentry item under Tech debt is stale.

### 2026-12-24 — docs: i18n and formatting rule

- **Type:** docs
- **Summary:** Added `.claude/rules/i18n-formatting.md`. It covers translated copy through `react-i18next`, dates in the gym's timezone, calendar dates as `PlainDate`, money from server `{ amountMinor, currency }`, and units stored as kg/cm/m. It loads for `src/**/*.ts(x)`.
- **Areas:** `.claude/rules/i18n-formatting.md`, `.claude/rules/coding-standards.md` (section 7 strings bullet now points to the new rule), `.claude/rules/ai-development.md` (rule map row and section 9 checklist item)
- **Architecture impact:** None yet. The rule plans `src/core/i18n/`, `src/locales/`, `src/shared/utils/format/` and `useFormatters()` in `features/preferences`. None of these exist yet.
- **Decisions & assumptions:** Strings go through `t()`, not a strings module. Adding `i18next`, `react-i18next` and `expo-localization` needs approval first. `expo-localization` needs a new development build.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** The first i18n change sets the `test` script to `TZ=UTC jest`, bumps the preferences store to version 2 with `migrate`, and replaces the hardcoded `accessibilityLabel` and tab titles in the scaffold.

### 2026-12-24 — chore: move AI rules to Claude Code only

- **Type:** chore
- **Summary:** Moved the 15 rule files from `.cursor/rules/` into `.claude/rules/` and deleted `.cursor/` and `.kiro/`, which held identical copies. Rules marked `alwaysApply` in Cursor load in every session. Rules that were scoped by glob now use Claude's `paths` frontmatter. Cross-references now say `.claude/rules/` and `<name>.md` instead of `.cursor/rules/` and `<name>.mdc`.
- **Areas:** `.claude/rules/**`, removed `.cursor/rules/**` and `.kiro/steering/**`
- **Architecture impact:** None. There is one rule source now, not two copies that could drift apart.
- **Decisions & assumptions:** Dropped the Cursor `description` field because Claude rules only read `paths`. `absolute-imports` was `alwaysApply` with globs, so it stays always loaded.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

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
