---
description: Testing & quality — unit, component, integration, Maestro E2E, coverage, regression, typecheck, lint, format, dependency and build validation
globs: **/*.test.{ts,tsx}, **/__tests__/**, .maestro/**, jest.config.js, eslint.config.js, .prettierrc*, eas.json, package.json
alwaysApply: false
---

# Testing & Quality Assurance

Stack: Jest 30 · jest-expo · React Native Testing Library 14 · MSW (network mocking) · Maestro (E2E) · TypeScript 6 · ESLint 10 (flat, `eslint-config-expo`) · Prettier 3 · expo-doctor · EAS Build.

## Test layout

```
src/features/<x>/__tests__/      # unit + component + integration tests for the feature
src/shared/**/__tests__/
src/core/**/__tests__/
test/
├── setup.ts                     # jest setup: mocks, MSW server, matchers
├── render.tsx                   # renderWithProviders, renderRouter helpers
├── msw/handlers/<x>.ts          # API handlers per feature
├── factories/<entity>.ts        # typed test data builders
└── db/                          # in-memory SQLite adapter for repository tests
.maestro/
├── flows/<journey>.yaml
├── subflows/login.yaml
└── config.yaml
```

- Name tests `<file>.test.ts(x)`. Describe behaviour: `it('shows expiry warning when 3 days remain')`.

## Test pyramid

| Layer       | Tool                        | Speed  | What                                                      |
| ----------- | --------------------------- | ------ | --------------------------------------------------------- |
| Unit        | Jest                        | ms     | Pure functions, services, schemas, mappers, stores, hooks |
| Component   | RNTL                        | fast   | Shared UI components & feature components in isolation    |
| Integration | RNTL + MSW + `renderRouter` | medium | Screen + hooks + API layer + cache + navigation together  |
| E2E         | Maestro                     | slow   | Critical user journeys on real builds                     |

## 1. Unit Testing

- **Must have unit tests:**
  - `features/*/services/*`: display derivations, formatting.
  - Zod schemas + DTO→model transforms: valid payloads, invalid payloads, unknown enum values falling back via `.catch`.
  - `core/errors/toAppError`: every row of the mapping table.
  - `core/auth`: single-flight refresh, state transitions, permission `can()`.
  - `core/sync`: outbox state machine, backoff, crash recovery, conflict policies.
  - `core/db/migrations`: upgrading from every shipped version.
  - `shared/utils`: money, date/timezone, url, redact.
  - Zustand stores: actions, `reset()`, `persist` migrate.
  - Custom hooks: with `renderHook`.
- Tests are **deterministic**:
  - Use fake timers (`jest.useFakeTimers()`) and a fixed system time (`jest.setSystemTime`).
  - Pin the timezone (`TZ=UTC` in the test script, plus explicit gym-timezone cases).
  - No real network, randomness or order dependence.
- Arrange–Act–Assert, one behaviour per test. Use `it.each` tables for mapping and edge cases:
  ```ts
  it.each([
    [{ status: "active", daysRemaining: 3 }, "Expires in 3 days"],
    [{ status: "active", daysRemaining: 0 }, "Expires today"],
    [{ status: "expired", daysRemaining: 0 }, "Expired"],
  ])("formats membership label %o → %s", (input, expected) => {
    expect(formatMembershipLabel(input)).toBe(expected);
  });
  ```
- Build test data with **factories**, never giant inline objects: `buildMembership({ status: 'frozen' })`.
- Repository and migration tests run against a **real SQLite engine** through the in-memory adapter in `test/db`, never against mocked SQL strings.

## 2. Component Testing

- Every component in `shared/components/` has tests covering its variants, its states (disabled, loading, error), its accessibility props and its callbacks.
- Test **behaviour the user sees**, not implementation details. Query priority:
  1. `getByRole('button', { name: 'Renew membership' })`
  2. `getByLabelText` / `getByPlaceholderText`
  3. `getByText`
  4. `getByTestId` (last resort; E2E hooks only)
- Use `userEvent` for interactions (`const user = userEvent.setup(); await user.press(...)`). Use `fireEvent` only for events `userEvent` doesn't support.
- Use RNTL's built-in matchers: `toBeOnTheScreen`, `toHaveTextContent`, `toBeDisabled`, `toHaveAccessibilityValue`.
- Render through `renderWithProviders` from `test/render.tsx` (theme, safe-area metrics, a fresh `QueryClient`). Await renders and async UI (`await render(...)`, `await screen.findBy...`).
- Assert accessibility: roles, labels and states are present (`ui-design-system.mdc` section 8).
- **No large snapshot tests.** Snapshots are allowed only for small, stable outputs (e.g. a formatted string), never for whole screens.
- Test both themes where the component branches on the theme.

## 3. Integration Testing

- Integration tests cover a **screen plus its real hooks, request functions, Zod schemas and cache**, with the network mocked at the HTTP level by **MSW**. Never mock `apiClient` or query hooks in integration tests.
  ```ts
  it("renews membership and shows the confirmed period", async () => {
    server.use(
      http.post(`${API}/memberships/:id/renew`, () =>
        HttpResponse.json(buildRenewResponse()),
      ),
    );
    await renderRouter(
      { "members/[id]": MembershipRoute },
      { initialUrl: "/members/m1" },
    );

    await userEvent
      .setup()
      .press(await screen.findByRole("button", { name: "Renew" }));

    expect(
      await screen.findByText("Valid until 31 Jan 2027"),
    ).toBeOnTheScreen();
  });
  ```
- Required integration scenarios for each feature's main screen:
  - Loading → success.
  - Empty state.
  - Error state + retry (MSW returns 500 / network error).
  - Server validation errors mapped onto form fields (422 with `fieldErrors`).
  - Permission-gated UI per role (`can()` true/false).
- Cross-cutting integration tests in `core/`:
  - 401 → refresh → retry. Concurrent 401s cause **one** refresh.
  - Refresh failure leads to forced sign-out.
  - Tenant switch clears the previous tenant's queries and discards late responses.
  - Offline → outbox enqueue → reconnect → sync → cache invalidated.
  - Pending (unconfirmed) operations are never shown as completed.
- Use `expo-router/testing-library` (`renderRouter`) to test navigation, route guards and deep-link params.
- MSW `onUnhandledRequest: 'error'`, so any request without a handler fails the test.
- Each test gets a fresh `QueryClient` (`retry: false`, `gcTime: Infinity`), and Zustand stores are reset between tests.

## 4. E2E Testing (Maestro)

- Write Maestro flows in `.maestro/flows/`. Run them against **development or preview builds** (never Expo Go), on an iOS simulator and an Android emulator.
- **Critical journeys** (each one is a flow, tagged `smoke` or `full`):
  | Journey                                                        | Tag   |
  | -------------------------------------------------------------- | ----- |
  | Sign up / join gym with code → onboarding                      | smoke |
  | Login → home → logout                                          | smoke |
  | View membership card + QR                                      | smoke |
  | View membership card **offline** (airplane mode / network off) | full  |
  | Purchase / renew membership (payment sandbox)                  | full  |
  | Book and cancel a class                                        | smoke |
  | Trainer check-in (scan/manual) → success and failure reasons   | full  |
  | Session expiry → re-login → return to original screen          | full  |
  | Switch gym (multi-tenant user)                                 | full  |
  | Deep link / notification open to a detail screen (cold start)  | full  |
  | Role-based home (member vs trainer vs owner)                   | full  |
- Flow rules:
  - Select elements by **accessibility label or visible text**. Use `testID` (`id:`) only when needed. Never use coordinates.
  - Start each flow with a clean state (`launchApp: { clearState: true }`). Reuse `subflows/` for login and common setup.
  - Use **dedicated test accounts and tenants** on the staging backend, seeded and reset by script. Never use production or real member data.
  - Wait for conditions (`extendedWaitUntil`, `assertVisible`). No fixed `sleep`.
  - Keep secrets out of YAML. Pass them with `-e` / environment variables.
  ```yaml
  appId: com.fitmyfeat.app
  tags: [smoke]
  ---
  - launchApp: { clearState: true }
  - runFlow: ../subflows/login.yaml
  - tapOn: "Membership"
  - assertVisible: "Active"
  - assertVisible: { id: "membership-qr" }
  ```
- Run them locally with `maestro test .maestro/flows --include-tags smoke`. In CI, smoke runs on PRs to `main` and the full suite runs nightly and before every release.

## 5. Test Coverage

- **Prioritize risk, not percentage.** Coverage targets by area (`coverageThreshold` in `jest.config.js`):
  | Area                                                                             | Lines/branches target |
  | -------------------------------------------------------------------------------- | --------------------- |
  | `src/core/auth/**`, `src/core/sync/**`, `src/core/errors/**`, `src/core/db/**`   | ≥ 90%                 |
  | `src/features/*/services/**`, `src/features/*/schemas/**`, `src/shared/utils/**` | ≥ 90%                 |
  | `src/features/*/api/**`, `src/features/*/hooks/**`, stores                       | ≥ 80%                 |
  | `src/shared/components/**`                                                       | ≥ 80%                 |
  | Global                                                                           | ≥ 70%                 |
- Exclude from coverage: route files in `src/app/` (thin wrappers), `*.types.ts`, barrels, generated files, `test/**`.
- These have **mandatory tests regardless of coverage numbers**: money formatting, membership status display, permission gating, tenant isolation, token refresh, outbox/sync, migrations, and the error mapping.
- Coverage must not drop on a PR. New code is tested in the same PR.
- Never write tests just to hit coverage targets: no tests without assertions, and no testing of trivial getters.

## 6. Regression Testing

- **Every bug fix starts with a failing test** that reproduces the bug (unit, integration or Maestro, at the lowest layer that catches it). The fix makes it pass, and the test stays forever.
- The whole Jest suite runs on every PR. A PR with failing or skipped tests doesn't merge.
- No `it.only` / `describe.only` (enforced by lint). `it.skip` needs a ticket reference and an expiry.
- Fix flaky tests immediately or quarantine them with a ticket. Never just re-run CI until it's green.
- Before an SDK upgrade, a major dependency bump or a release: run the full Jest suite + full Maestro suite on both platforms, plus a manual smoke check of the release build.
- Contract regressions: API schema tests run against recorded fixtures of real (anonymized) responses. Update fixtures together with schema changes.

## 7. Type Checking

- `npm run typecheck` (`tsc --noEmit`) must pass with **zero errors** before every commit or push, and in CI.
- Typed-route declarations (`.expo/types`) must exist before `tsc` runs in CI (generate them in the pipeline, or commit the generated declarations if your workflow requires it).
- No new `@ts-expect-error` without a reason comment. No `any` (`coding-standards.mdc` section 1).
- Test files are type-checked too. Factories and MSW handlers are fully typed from schemas.

## 8. Linting

- `npm run lint` (`expo lint`, flat config extending `eslint-config-expo`) passes with **`--max-warnings 0`**.
- Required rule sets: `react-hooks` (rules-of-hooks, exhaustive-deps), `import/no-cycle` + layer restrictions (`absolute-imports.mdc`), `@typescript-eslint` recommended, `no-console`, `eslint-plugin-testing-library` + `eslint-plugin-jest` for test files (no `.only`, no conditional expects, prefer RNTL queries), `eslint-config-prettier` last to disable formatting rules.
- Don't disable lint rules inline unless there's a reason comment. Never disable them file-wide.
- New lint rules are introduced with a fix-all PR, not as warnings left to accumulate.

## 9. Formatting

- Prettier formats everything (TS, TSX, JSON, YAML, MD). Don't format by hand and don't argue about style in reviews.
  ```json
  // .prettierrc
  {
    "singleQuote": true,
    "trailingComma": "all",
    "printWidth": 100,
    "semi": true,
    "plugins": ["prettier-plugin-tailwindcss"]
  }
  ```
- `prettier --check .` runs in CI. `prettier --write` runs on staged files in pre-commit.
- `.prettierignore` covers generated output (`ios/`, `android/`, `.expo/`, `dist/`, coverage, lockfiles).
- Editors format on save using the project's Prettier version.

## 10. Dependency Validation

- Install with `npx expo install` (`react-native-expo.mdc` section 1). Commit the lockfile, and use `npm ci` in CI.
- Run these on every PR that touches `package.json` or the lockfile, and weekly in CI:
  ```bash
  npx expo install --check     # versions match the Expo SDK
  npm run doctor               # expo-doctor: config, duplicates, native compat
  npm audit --omit=dev --audit-level=high
  ```
  All must pass. Fix high or critical vulnerabilities, or document why they're accepted.
- Use Renovate/Dependabot with **Expo SDK packages grouped together**. Never auto-merge native or Expo packages.
- No duplicate native packages (expo-doctor checks). Remove dependencies that nothing uses.
- Every PR that adds a dependency explains it: why it's needed, whether it supports the New Architecture, its bundle size impact, and its license.

## 11. Build Validation

- EAS profiles in `eas.json`: `development` (dev client), `preview` (internal, release-mode, staging API), `production` (store, production API). Each profile sets `APP_ENV` and its env vars through EAS environment variables.
- **When to validate builds:**
  | Change                                                                   | Required validation                                                                           |
  | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
  | JS-only                                                                  | Jest + typecheck + lint in CI; preview OTA (`eas update --channel preview`) for QA            |
  | Native dep / config plugin / `app.config.ts` / permissions / SDK upgrade | `eas build --profile preview --platform all` + Maestro smoke on both builds                   |
  | Release                                                                  | `eas build --profile production --platform all` + full Maestro + manual smoke on real devices |
- Production build checklist (both platforms):
  - The build succeeds with no warnings about missing env vars (validated by `env.ts`).
  - The app launches **in release mode** and gets through splash → login → home on a real device.
  - It points to the production API over HTTPS, with no dev menus, debug logs or cleartext traffic.
  - Versions are bumped (`version`, `buildNumber`/`versionCode` via EAS remote versioning). The `runtimeVersion` fingerprint changed if native code changed.
  - Deep links, push notifications, the payment sandbox → production switch, and the app icon/splash in light and dark mode are all checked.
  - Bundle size and cold start are within budget (`animation-performance.mdc` section 14).
- OTA updates go out only to builds with a matching `runtimeVersion`, and are tested on a preview channel before production.

## CI pipeline (per PR)

```
npm ci
 → prettier --check .
 → npm run lint -- --max-warnings 0
 → npm run typecheck
 → npm test -- --ci --coverage
 → npx expo install --check && npm run doctor        (if deps changed)
 → eas build --profile preview (if native changed) → maestro smoke
```

## Definition of Done (every task)

- [ ] Code follows all rules in `.cursor/rules/`
- [ ] Unit/component/integration tests added or updated; bug fixes include a regression test
- [ ] `npm run typecheck`, `npm run lint`, `prettier --check`, `npm test` all pass locally
- [ ] Checked on iOS **and** Android (dev build), light **and** dark mode, with accessibility basics
- [ ] Loading, empty, error and offline states handled
- [ ] No secrets, no sensitive logging, no `console.*`, no dead code
- [ ] Native changes: preview build + Maestro smoke passed on both platforms
