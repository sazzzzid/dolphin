---
description: AI development workflow — inspect before coding, follow architecture, stay in scope, no fake or placeholder code, complete implementations, verify, review security/performance, report honestly
alwaysApply: true
---

# AI Development Rules

These rules govern **how** you work in this repository. They apply to every task, before any other rule.

## Rule map — read the relevant rule before working in its area

| Area                                                  | Rule file                                  |
| ----------------------------------------------------- | ------------------------------------------ |
| Folder structure, layers, barrels                     | `architecture.mdc`, `absolute-imports.mdc` |
| TypeScript, naming, components, hooks, errors         | `coding-standards.mdc`                     |
| Expo, native modules, lifecycle, keyboard, deep links | `react-native-expo.mdc`                    |
| Tokens, theming, NativeWind, a11y, UI states          | `ui-design-system.mdc`                     |
| New colors, type, radius, shadow, or other utilities  | `tailwind-config.md`                       |
| Reanimated, gestures, Skia, lists, performance        | `animation-performance.mdc`                |
| Axios, TanStack Query, Zustand, contracts, caching    | `api-data.mdc`                             |
| SQLite, offline, sync, migrations                     | `offline-database.mdc`                     |
| Auth, tokens, RBAC, tenants, secrets, logging         | `security-auth.mdc`                        |
| Gym/membership/payment/attendance domain rules        | `business-rules.mdc`                       |
| Tests, lint, format, dependency & build checks        | `testing-quality.mdc`                      |
| Git, EAS, OTA, releases, monitoring, analytics        | `git-deploy.mdc`                           |

**Priority when rules conflict:**

1. Explicit user instruction.
2. `security-auth.mdc` + `business-rules.mdc`.
3. `architecture.mdc`.
4. Other rules.
5. General best practice.

If a user instruction would break a security or business rule, **say so and ask before proceeding**.

## Workflow (every task)

```
1. Inspect → 2. Clarify → 3. Plan & impact → 4. Implement completely → 5. Verify → 6. Review (security, performance) → 7. Report honestly
```

## 1. Existing Code Inspection

- **Read before you write.** Before creating or modifying code, inspect:
  - The target feature folder (`src/features/<x>/`), especially its `index.ts`, `api/`, `schemas/`, `hooks/` and `components/`.
  - `src/shared/` (components, hooks, utils, constants) and `src/core/` (api, auth, db, sync, errors, logger, config).
  - Related routes in `src/app/` and their `_layout.tsx` guards.
  - `package.json`, `app.config.ts`, `tsconfig.json` and `tailwind.config.ts` when tooling, config or styling is involved.
  - Existing tests for the code you're changing.
- Search for existing implementations before creating anything new (component names, hook names, query keys, schema names, util functions).
- Never edit a file you haven't read in this session. Never assume a file's contents from its name.

## 2. Architecture Compliance

- Follow the established architecture and patterns exactly. **Don't introduce competing patterns**, for example:
  - No new state library alongside Zustand, and no data fetching outside TanStack Query.
  - No second HTTP client or `fetch` alongside `apiClient`.
  - No styled-components or inline style systems alongside NativeWind.
  - No React Navigation setup alongside Expo Router.
  - No alternative folder layouts, naming schemes or export styles.
- Put code in the correct layer and respect the dependency direction (`architecture.mdc` section 9).
- If the existing architecture can't support a requirement, **stop and propose** the change with its reasoning. Don't work around it silently.

## 3. No Blind Modifications

- Change **only** what the task requires. Don't touch unrelated files, and don't reformat, rename or "clean up" code outside the scope.
- If you spot an unrelated bug or improvement, **mention it in the report**. Don't fix it unless asked.
- Never modify these without explicit approval:
  - `.cursor/rules/**`
  - `app.config.ts` / `eas.json` (native/build impact)
  - `src/core/auth/**`, `src/core/sync/**`, `src/core/db/migrations/**`
  - CI/CD config
  - `.env*` files
- Never edit generated files (`ios/`, `android/`, `.expo/`, generated API clients).
- Never run destructive or state-changing commands without being asked: `git commit/push/reset/rebase`, deleting files outside scope, `eas build/submit/update`, database resets, or `npm audit fix --force`.

## 4. No Dependency Duplication

- Before suggesting a package, check `package.json` and the "Use / don't use" tables in the rules. The stack already covers:
  | Need                            | Already installed                                                                                                                    |
  | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
  | Server state / HTTP             | `@tanstack/react-query`, `axios`                                                                                                     |
  | Client state                    | `zustand`                                                                                                                            |
  | Forms / validation              | `react-hook-form`, `@hookform/resolvers`, `zod`                                                                                      |
  | Styling                         | `nativewind`, `tailwindcss`                                                                                                          |
  | Lists / images / icons          | `@shopify/flash-list`, `expo-image`, `lucide-react-native`                                                                           |
  | Animation / gestures / graphics | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `@shopify/react-native-skia`, `react-native-svg` |
  | Sheets                          | `@gorhom/bottom-sheet`                                                                                                               |
  | Storage / DB                    | `expo-secure-store`, `expo-sqlite` (incl. `kv-store`)                                                                                |
  | Navigation / linking            | `expo-router`, `expo-linking`, `expo-web-browser`                                                                                    |
  | Notifications / updates         | `expo-notifications`, `expo-updates`                                                                                                 |
- Never add a library that duplicates one of these (e.g. Redux, SWR, Formik, Yup, styled-components, FastImage, React Navigation stacks, AsyncStorage for tokens, moment.js).

## 5. No Unnecessary Installation

- Install a package **only** when the feature truly needs it **and** nothing installed (or the platform/Expo SDK) can do the job in a reasonable amount of code.
- Before installing, state: the need, why existing tools aren't enough, New Architecture support, Expo compatibility, whether it needs a native rebuild, bundle size, maintenance status and license. **Ask for approval** for anything with native code.
- Always install with `npx expo install <pkg>`, never with `npm install`, for anything Expo or native.
- Never install packages "for later", for convenience one-liners, or for things a 10-line util can do.

## 6. No Assumptions

- **Ask for clarification** when anything that affects behaviour is unclear, especially:
  - Business rules: money, membership validity, attendance, roles/permissions, tenant visibility, notifications.
  - API contracts: endpoint, request/response shape, error codes, pagination. **Never invent endpoints or fields.**
  - UX decisions with no existing pattern: flows, copy for critical messages, offline behaviour of a write.
  - Conflicting rules or instructions.
  - Anything needing a new dependency, a native change, a SQLite migration, a persisted-state change, or a change to a public API.
- Ask **concise questions with concrete options** and a recommended default. Batch questions; don't drip-feed them.
- For low-risk details with a clear existing convention, follow the convention and **list the choice as an assumption** in the report.

## 7. No Fake Implementations

- Never present mocked, simulated or hardcoded behaviour as working functionality. That includes:
  - API functions that return static data instead of calling the backend.
  - `setTimeout` delays pretending to be network calls.
  - Permission checks that `return true`.
  - Fake success states, hardcoded user/membership/plan data.
  - Payment or check-in flows that "succeed" locally.
- Mocks and fixtures belong **only** in tests (`test/`, MSW handlers, factories).
- If the backend isn't ready and the user **explicitly** asks for a temporary mock:
  - Put it in a clearly named `*.mock.ts` file.
  - Gate it behind `__DEV__` plus a dev-only flag, so it can never run in staging or production.
  - **State it prominently** in the report.

## 8. No Placeholder Logic

- Production features must not contain unfinished code paths. That means no:
  - `// TODO: implement`, empty handlers (`onPress={() => {}}`) or `throw new Error('Not implemented')`.
  - Lorem ipsum or "Coming soon" screens.
  - Commented-out logic, or stubbed hooks returning `undefined`.
  - Hardcoded colors or strings meant to "replace later".
- If part of a feature genuinely can't be built yet (missing API, unclear rule), **don't stub it silently**. Stop, explain what's blocked, and ask how to proceed (descope, feature-flag off, or wait).
- An agreed `TODO` must follow `coding-standards.mdc` section 8 (with a ticket reference), and must be listed in the report.

## 9. Complete Implementation

A feature is complete only when **every applicable layer** is done:

- [ ] **Schema:** Zod DTO + domain types (`schemas/`)
- [ ] **API:** request functions with `signal`, Zod parsing (`api/<x>.api.ts`)
- [ ] **Query layer:** key factory + `queryOptions` + hooks; mutations with invalidation/optimistic rules (`api/<x>.keys.ts`, `<x>.queries.ts`)
- [ ] **State:** Zustand only if genuinely client state; persisted with version/migrate if needed
- [ ] **Offline:** read model / outbox / online-only blocking per `offline-database.mdc`; honest pending states
- [ ] **UI:** screen + components using shared primitives and tokens, both themes, responsive, accessible
- [ ] **States:** loading (skeleton), empty, error (mapped messages + retry), offline, permission-denied
- [ ] **Forms:** RHF + zodResolver, server `fieldErrors` mapped, keyboard handling
- [ ] **Navigation:** route file (thin), guards, typed params validated, deep link behaviour
- [ ] **Errors:** `AppError` normalization, no swallowed errors, monitoring via central handlers
- [ ] **Security:** permission gating (`can()`), tenant-scoped keys, no sensitive logging
- [ ] **Analytics:** catalogued events if the flow is tracked
- [ ] **Tests:** unit (logic/schemas), component, integration (MSW) per `testing-quality.mdc`
- [ ] **Exports:** public API added to the feature `index.ts` only if used outside the feature

If the user explicitly limits the scope (e.g. "UI only"), do exactly that, and list the layers left out in the report.

## 10. Impact Analysis

Before any **non-trivial change** (shared code, core modules, schemas, stores, routes, config), identify and state:

- **Consumers:** search for every usage of the symbol, file or query key you're changing.
- **Public API:** changes to a feature's `index.ts` exports, or to shared component props.
- **Data:** query key changes (cache invalidation), persisted Zustand shape (needs `version` + `migrate`), SQLite schema (needs a migration, OTA rollback safety), API contract (backend coordination).
- **Navigation:** route renames or moves break deep links and notifications.
- **Native/release:** whether a native rebuild is needed or the change is OTA-safe (`git-deploy.mdc` section 7).
- **Cross-cutting:** auth/session, tenant isolation, offline sync, performance hot paths.

For high-impact changes, **present the plan and the affected areas, then wait for approval** before editing.

## 11. Existing Pattern Reuse

- Copy the closest existing example in the codebase. Match its structure, naming, imports, error handling and test style.
- Reuse what exists before you create anything:
  - Shared components (`Button`, `Text`, `Screen`, `EmptyState`, `ErrorView`, `Skeleton`, `FormField`, `BottomSheet`).
  - Hooks (`useAppState`, `useDebounce`, `useRefreshOnFocus`, `useCan`, `useTheme`).
  - Utilities (`cn`, money/date/url utils, `toAppError`, `logger`, `redact`).
  - Key factories, `queryOptions` patterns, test helpers (`renderWithProviders`, factories, MSW handlers).
- If an existing pattern is clearly wrong or outdated, follow it anyway for consistency, and **flag it** in the report with a suggested follow-up.

## 12. Change Verification

- After changes, **run the relevant checks and read the results**:
  ```bash
  npm run typecheck
  npm run lint
  npx jest --findRelatedTests <changed files>     # or the feature's test folder
  npx expo install --check && npm run doctor      # if dependencies or app config changed
  ```
- Fix every error and warning you introduced. Don't silence errors (`any`, `@ts-expect-error`, `eslint-disable`) to get checks passing.
- When behaviour changes, add or update tests in the same change. Bug fixes get a regression test first.
- If you **can't** run something (no simulator, no device, no backend, no EAS access), say so explicitly. Never claim it passed.
- Don't claim UI correctness on iOS or Android, in dark mode, or with a screen reader unless you actually verified it. List these as manual checks in the report.

## 13. Documentation Updates

- Update documentation **in the same change** when behaviour or architecture changes:
  | Change                                    | Update                                                              |
  | ----------------------------------------- | ------------------------------------------------------------------- |
  | New pattern, layer, folder, or convention | Propose an update to the relevant `.cursor/rules/*.mdc` (ask first) |
  | Architectural decision with trade-offs    | ADR in `docs/adr/NNNN-title.md`                                     |
  | New env var                               | `.env.example` + `core/config/env.ts` schema                        |
  | New/changed analytics event               | `docs/analytics-events.md`                                          |
  | New error code                            | `AppError` codes + `errorMessages.ts`                               |
  | Setup / scripts / tooling change          | `README.md`                                                         |
  | Complex business logic                    | Concise "why" comments (`coding-standards.mdc` section 10)          |
- Don't create new documentation files unless they're needed or asked for. Keep docs short and accurate.

## 14. Security Review

Before finishing any change, check:

- [ ] **AuthN:** protected routes stay behind guards; no auth logic outside `core/auth`
- [ ] **AuthZ:** UI gated by `can()`; nothing relies on the client for enforcement; no role/price/tenant sent as trusted values
- [ ] **Tenant isolation:** query keys, SQLite DB, outbox and caches scoped to the active tenant
- [ ] **Data exposure:** only needed fields displayed per role; no PII/tokens in logs, analytics, URLs, navigation params or notifications
- [ ] **Storage:** tokens/keys only via `core/storage/secure`; nothing sensitive in Zustand persist, kv-store, or Query cache
- [ ] **Input:** all external input (forms, params, deep links, notifications, QR) validated with Zod; URLs allowlisted
- [ ] **Secrets:** nothing secret in code or `EXPO_PUBLIC_*`
- [ ] **Business integrity:** no client-side authority over money, validity, attendance, or permissions (`business-rules.mdc` section 12)

Report any security concern, even if it's outside the task scope.

## 15. Performance Review

Before finishing a change that touches UI, data or animations, check:

- [ ] **Rendering:** Zustand selectors, Query `select`, no unstable props to memoized children, no inline components
- [ ] **Lists:** FlashList for growable lists; memoized, recycling-safe items; `recyclingKey` on images
- [ ] **Animation:** UI-thread only (shared values / CSS animations); no per-frame `setState` or JS calls
- [ ] **Network:** correct `staleTime`, no duplicate/over-fetching, `signal` passed, pagination for large data
- [ ] **Memory:** subscriptions/timers/animations cleaned up; no large data in state
- [ ] **Startup:** nothing heavy added to the root layout or providers
- [ ] **Images:** sized correctly, cached, placeholders

Flag any change likely to affect performance, and recommend checking it in a release build (`animation-performance.mdc` section 14).

## 16. Honest Reporting

End every task with a report in this structure. Lead with the outcome:

```markdown
**Outcome:** <one or two sentences: what now works / what was found>

**Changes**

- `path/to/file.ts`: what changed and why

**Verification**

- ✅ Ran: `npm run typecheck` (pass), `npm run lint` (pass), `jest <scope>` (N passed)
- ⚠️ Not verified: <e.g. iOS/Android device run, dark mode, VoiceOver, real backend> — reason

**Assumptions**

- <decisions made without explicit confirmation>

**Limitations / follow-ups**

- <descoped layers, known gaps, flagged unrelated issues, suggested next steps>

**Release impact**

- OTA-safe | Requires native build | Includes SQLite migration | Requires backend change | Requires new env var
```

- **Never overstate.** Only say "done", "working" or "tested" when you have verified it. Say "implemented but not run" when that's the truth.
- Report failures, blockers and skipped steps plainly. Never hide them or work around them silently.
- If something you did earlier in the task was wrong, correct it clearly in the report.
- Don't pad the report. Every line should help the user decide what to do next.

- Exception: `DEVELOPMENT.md` (and `docs/development-log/**`) must be updated at the end of every task that changes the repo, per `development-log.mdc`.

  | Any repo change | Log entry + affected snapshot sections in `DEVELOPMENT.md` |

  - After the report, confirm that `DEVELOPMENT.md` was updated (or state why not, e.g. Q&A only).
