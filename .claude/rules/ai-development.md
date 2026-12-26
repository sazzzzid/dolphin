# AI Development Rules

How to work in this repository. These apply to every task.

## Rule map

**In `.claude/rules/`** (open by themselves for matching files). When planning, or before creating the first file in an area, open the rule yourself.

| Area | Rule |
| --- | --- |
| Folders, layers, barrels, imports | `architecture.md`, `absolute-imports.md` |
| TypeScript, naming, components, hooks, errors | `coding-standards.md` |
| Global vs local state, prop drilling | `state-management.md` |
| Backend calls, TanStack Query, store setup | `api-data.md` |
| Login, tokens, secrets, logging | `security-auth.md` |
| Forms and keyboard | `forms.md` |
| Theme, components, accessibility, loading/empty/error | `ui-design-system.md`, `tailwind-config.md` |
| Skeleton (shimmer) loading: look, timing, states | `skeleton-loading.md` |
| User-facing text and languages | `user-text.md` |
| Lists, images, rendering, animation basics | `performance.md` |
| Expo, native config, lifecycle, deep links | `react-native-expo.md` |
| Tests and checks | `testing-quality.md` |
| Branches, commits, releases | `git.md` |
| Development log | `development-log.md` |

**In `docs/rules-later/`** (never open by themselves, because that work hasn't started). **Read the file before the first task in its area.** Other rules may refer to them by name.

| Before you build | Read |
| --- | --- |
| Anything about gyms: joining, approval, records (PRs), memberships, payments, attendance | `business-rules.md`, `gym-access.md` |
| Offline storage, SQLite tables, sync | `offline-database.md` |
| Push notifications or reminders | `push-notifications.md` |
| Account deletion, a permission prompt, in-app payment, health data, a store submission | `app-store-compliance.md` |
| Showing dates, money, weights, heights or distances | `i18n-formatting.md` |
| Gestures, Skia charts, worklets, performance profiling | `animation-performance.md` |
| CI, EAS builds, over-the-air updates, a store release, monitoring, analytics | `git-deploy.md`, `testing-release.md` |

When an area becomes everyday work, move its file into `.claude/rules/`, give it narrow `paths`, and update both tables.

**Gym features are future goals.** Don't build, scaffold or plan them unless the user starts one.

**Priority when rules conflict:** the user's explicit instruction, then `security-auth.md` and `business-rules.md`, then `architecture.md`, then the rest. If an instruction would break a security rule, say so and ask first.

## 1. Existing Code Inspection

Read before you write: the target feature, `src/shared`, `src/core`, related routes and existing tests. Search for an existing component, hook or helper before creating one.

## 2. Architecture Compliance

Follow the existing patterns and layers. Don't add a second state library, HTTP client, styling system or navigation setup. If the architecture can't support a requirement, stop and propose a change.

## 3. No Blind Modifications

- Change only what the task needs. Report unrelated problems instead of fixing them.
- Ask before changing: `.claude/rules/**`, `app.config.ts`, `eas.json`, database migrations, CI config, `.env*` files.
- Never edit generated files (`ios/`, `android/`, `.expo/`).
- Never commit, push, reset, run EAS commands or reset a database unless asked.

## 4. No Dependency Duplication

Check `package.json` first. The stack already covers server state, HTTP, client state, forms, validation, styling, lists, images, icons, animation, sheets, storage, navigation and notifications.

## 5. No Unnecessary Installation

- Install only when nothing in the stack, Expo or about 10 lines of code does the job.
- State why it's needed, New Architecture and Expo support, and whether it needs a native rebuild. **Ask before installing anything.**
- Install with `npx expo install <pkg>` (dev tools: `pnpm add -D`).

## 6. No Assumptions

Ask when something that changes behaviour is unclear: API contracts, business rules, permissions, critical wording. **Never invent endpoints or fields.** Batch questions, give options and a recommended default. For small details, follow the existing convention and list it as an assumption.

## 7. No Fake Implementations

Never present mocked or hardcoded behaviour as working: static data instead of an API call, `setTimeout` as a network, permission checks that return `true`, local "success". Mocks belong only in tests.

## 8. No Placeholder Logic

No `TODO: implement`, empty handlers, "coming soon" screens or commented-out code. If something can't be built yet, stop and explain what blocks it.

## 9. Complete Implementation

Finish every layer that applies: schema, API function, query hook, screen, loading / empty / error states, both a light and a dark theme, accessibility, text through `t()`, tests. If the user limits the scope, do exactly that and list what was left out.

## 10. Impact Analysis

Before changing shared code, stores, schemas, routes or config, find every usage and say what is affected: query keys, persisted shapes (`version` + `migrate`), deep links, native rebuild. For high-impact changes, present the plan and wait for approval.

## 11. Existing Pattern Reuse

Copy the closest existing example. If a pattern looks wrong, follow it and flag it.

## 12. Change Verification

- Run `pnpm run check` (format, lint, types, tests) and read the result. Fix what you broke; don't silence it.
- New behaviour gets a test. A bug fix starts with a failing test.
- If you can't run something (device, backend), say so. Never claim it passed.

## 13. Documentation Updates

New env var → `.env.example` and `core/config/env.ts`. Big decision with trade-offs → `docs/adr/NNNN-title.md`. Any repo change → `DEVELOPMENT.md`. Create no other documents unless asked.

## 14. Security Review

No tokens, passwords or personal data in logs, URLs, Zustand or kv-store. No tokens or passwords in the Query cache either. Personal data from the backend, such as the profile, may be there, but only in memory: never persist it, put the user's id in its query key, and clear it on sign-out. All outside input goes through Zod. Nothing secret in `EXPO_PUBLIC_*`. The backend decides everything about access and money. Report any security concern, even outside the task.

## 15. Performance Review

Zustand selectors, FlashList for lists that grow, no per-frame `setState`, listeners cleaned up, nothing heavy in the root layout.

## 16. Honest Reporting

Lead with the outcome. Then what changed, what was checked, what was **not** checked, assumptions, and whether a native rebuild is needed. Say "written but not run" when that's true. If you got something wrong earlier, correct it plainly.
