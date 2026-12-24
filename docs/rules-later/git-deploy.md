# Git, Deployment & Infrastructure

**One person builds this app.** Everyday git rules are in `.claude/rules/git.md` and win over this file. The sections on reviews describe a team; use them only if someone else joins.

Stack: Git · GitHub Actions and/or EAS Workflows · EAS Build · EAS Submit · EAS Update (`expo-updates`) · crash/error monitoring (e.g. Sentry) · product analytics behind `core/analytics`.

## 1. Git Branching

- **Trunk-based with release branches:**
  | Branch                                                         | Purpose                               | Rules                                                                |
  | -------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
  | `main`                                                         | Always releasable; source for staging | Protected; PR only; all checks green; squash merge                   |
  | `feat/*`, `fix/*`, `refactor/*`, `chore/*`, `test/*`, `docs/*` | Short-lived work (≤ 3 days)           | Branched from `main`, rebased on `main`, deleted after merge         |
  | `release/<major>.<minor>`                                      | Store release stabilization           | Cut from `main` at code freeze; only fixes; tagged on release        |
  | `hotfix/*`                                                     | Urgent production fix                 | From the release tag/branch; merged to release branch **and** `main` |
- Branch names include the ticket: `feat/FMF-123-membership-renewal`, `fix/FMF-456-checkin-timezone`.
- Never commit directly to `main` or `release/*`. No force-pushes to protected branches.
- Keep branches small and current: rebase on `main` daily, and resolve conflicts on the branch, not in the merge.
- Ship unfinished work behind **feature flags** (server-driven), not long-lived branches.

## 2. Commit Convention

- Use [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`
  | Type       | Use                                          |
  | ---------- | -------------------------------------------- |
  | `feat`     | New user-facing functionality                |
  | `fix`      | Bug fix                                      |
  | `perf`     | Performance improvement                      |
  | `refactor` | Code change without behaviour change         |
  | `test`     | Tests only                                   |
  | `docs`     | Documentation                                |
  | `build`    | Dependencies, EAS, app config, native config |
  | `ci`       | CI/CD pipelines                              |
  | `chore`    | Tooling, housekeeping                        |
  | `revert`   | Reverts a previous commit                    |
- **Scopes** match features and core modules: `auth`, `membership`, `plans`, `payments`, `attendance`, `bookings`, `members`, `roles`, `notifications`, `sync`, `db`, `api`, `ui`, `deps`, `release`.
- The subject is imperative, lowercase, ≤ 72 characters, and has no trailing period: `fix(attendance): use gym timezone for check-in date`.
- The body explains **why**. The footer references the ticket (`Refs: FMF-123`).
- Breaking changes: `feat(api)!: switch to v2 membership endpoints` + a `BREAKING CHANGE:` footer.
- Mark native-affecting changes clearly (`build(deps): ...`), because they decide between an OTA update and a store build.
- Enforce with `commitlint` (commit-msg hook) and validate the PR title (squash-merge title = final commit).

## 3. Pull Request Standards

- Solo: `pnpm run check` passes, then merge. With a team: every change goes through a PR with one approving review.
- With a team, **two approvals + CODEOWNERS** for sensitive areas (solo: ask Claude for a review first): `src/core/auth/**`, `src/core/sync/**`, `src/core/db/migrations/**`, `src/features/payments/**`, `app.config.ts`, `eas.json`, `.github/**`, `.eas/**`, and `.claude/rules/**`.
- PRs are small and focused (aim for under ~400 changed lines, excluding tests and generated files). One concern per PR.
- The PR title follows Conventional Commits. The PR template requires:
  ```markdown
  ## What & why

  ## Ticket

  ## Type of release

  - [ ] OTA-compatible (JS/assets only)
  - [ ] Requires new native build (native dep, config plugin, permissions, SDK)
  - [ ] Includes SQLite migration (backward compatible? yes/no)
  - [ ] Requires backend change / minimum backend version
  - [ ] Privacy inventory updated? yes / no-change (`app-store-compliance.md` section 3)

  ## Screenshots / video (iOS + Android, light + dark)

  ## Test evidence (unit / integration / Maestro)

  ## Risk & rollback plan
  ```
- Merge requires: all CI checks green, all conversations resolved, the branch up to date with `main`, and a **squash merge**.
- Reviewers check correctness, the rules in `.claude/rules/`, security/tenant isolation, offline/pending-state honesty, accessibility, tests, and whether the change is OTA-safe.
- Automated reviews (Bugbot / security review) add to human review. They never replace it.

## 4. Environment Management

- There are three isolated environments:
  |                        | Development             | Staging                     | Production             |
  | ---------------------- | ----------------------- | --------------------------- | ---------------------- |
  | `APP_ENV`              | `development`           | `staging`                   | `production`           |
  | EAS environment        | `development`           | `preview`                   | `production`           |
  | Bundle ID / package    | `com.fitmyfeat.app.dev` | `com.fitmyfeat.app.staging` | `com.fitmyfeat.app`    |
  | App name               | FitMyFeat (Dev)         | FitMyFeat (Staging)         | FitMyFeat              |
  | Scheme                 | `fitmyfeat-dev`         | `fitmyfeat-staging`         | `fitmyfeat`            |
  | API                    | local / dev API         | staging API                 | production API (HTTPS) |
  | Payments               | sandbox                 | sandbox                     | live                   |
  | Data                   | fake                    | seeded test tenants         | real                   |
  | Monitoring / analytics | disabled or dev project | staging env                 | production env         |
- `app.config.ts` derives the bundle ID, name, scheme, icon (with an env badge), associated domains and plugin config from `APP_ENV`, so all three apps can be installed side by side.
- Env values live in **EAS environment variables** per environment (`eas env:*`). Local development uses gitignored `.env.local`. `env.ts` validates them at startup (`security-auth.md` section 8).
- Never point a dev or staging build at production data or production payments. Never use real member data outside production.
- Each environment has its own push credentials and notification config, its own deep-link domains, and its own monitoring and analytics projects or environment tags.

## 5. CI/CD Standards

- Required **PR checks** (block merge): format, lint (`--max-warnings 0`), typecheck, Jest with coverage, dependency validation when deps change, and a preview build + Maestro smoke when native code changes (`testing-quality.md`).
- **Pipelines:**
  | Trigger                         | Pipeline                                                                                                                                                     |
  | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | PR opened/updated               | PR checks; optional `eas update --branch pr-<n>` preview for QA                                                                                              |
  | Merge to `main`                 | Checks → compute fingerprint → if native unchanged: `eas update --channel preview`; if changed: `eas build --profile preview --platform all` → Maestro smoke |
  | Release tag `v*` on `release/*` | `eas build --profile production --platform all` → full Maestro → `eas submit` to TestFlight / Play internal track                                            |
  | Approved OTA hotfix             | `eas update` on production channel with staged rollout (section 7)                                                                                           |
  | Nightly                         | Full Maestro suite, `expo install --check`, `expo-doctor`, `pnpm audit`                                                                                       |
- CI uses `pnpm install --frozen-lockfile`, a pinned Node version (`.nvmrc` and the `node` field in `eas.json`), and cached dependencies, and runs EAS commands with `--non-interactive` using an `EXPO_TOKEN` secret.
- **Production builds and production OTA updates are published from CI only**, never from developer machines.
- Pipelines are code (`.github/workflows/*` or `.eas/workflows/*`), reviewed like any other code (CODEOWNERS).
- Fingerprint-based build reuse: skip a native rebuild when the runtime fingerprint is unchanged, and reuse the existing build for Maestro.

## 6. EAS Build

- All installable builds are produced by **EAS Build**. The `ios/` and `android/` folders are generated (CNG) and never committed (`react-native-expo.md` section 6).
  ```jsonc
  // eas.json
  {
    "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
    "build": {
      "base": { "node": "22.x", "env": {} },
      "development": {
        "extends": "base",
        "developmentClient": true,
        "distribution": "internal",
        "environment": "development",
        "channel": "development",
      },
      "preview": {
        "extends": "base",
        "distribution": "internal",
        "environment": "preview",
        "channel": "preview",
      },
      "production": {
        "extends": "base",
        "environment": "production",
        "channel": "production",
        "autoIncrement": true,
      },
    },
    "submit": {
      "production": { "ios": {}, "android": { "track": "internal" } },
    },
  }
  ```
- Versioning: `appVersionSource: "remote"` + `autoIncrement` manage `buildNumber`/`versionCode`. The user-facing `version` is set in `app.config.ts` (SemVer, section 8).
- Credentials (keystores, certificates, provisioning profiles, APNs/FCM keys) are **managed by EAS**. Never commit them or share them through chat or drive.
- `runtimeVersion: { policy: 'fingerprint' }`, so OTA updates only reach compatible binaries.
- Development builds: each developer installs the dev-client build for their platform. Rebuild after native changes.
- Preview builds use internal distribution for QA, pointing at staging.
- Production builds go out with `eas submit`: TestFlight → App Store review, and the Play internal track → production via staged rollout.

## 7. OTA Updates

- **Channels map to build profiles:** `development`, `preview`, `production`. Each channel points to an EAS Update branch of the same name.
- **OTA is only for JS/TS and asset changes** that are compatible with the installed binary's `runtimeVersion`. Never use OTA for native dependencies, config plugins, permissions, entitlements, the scheme, icons/splash, or SDK upgrades. The fingerprint policy blocks these automatically; never work around it.
- OTA updates must follow store guidelines: bug fixes and improvements only, never a change to the app's core purpose or a way around review.
- **Promotion path:** publish to `preview` → QA on staging → **republish the same update group** to `production` (`eas update:republish`). Never rebuild a different bundle for production.
- **Staged rollout** for production updates: 10% → 50% → 100%, watching monitoring (section 10) at each step.
- Update message = conventional commit summary + ticket: `eas update --channel preview --message "fix(attendance): gym timezone in check-in date (FMF-456)"`.
- Client update behaviour:
  - Default: check on launch, download in the background, apply on **next cold start**.
  - Critical fixes: `checkForUpdateAsync` → `fetchUpdateAsync` on foreground, then prompt "Update ready, restart now". **Never reload automatically** during a payment, check-in, booking, form entry or an active sync.
- **OTA updates with SQLite migrations or persisted-state version bumps** must be backward compatible (additive only), because rolling back to an older bundle must still work with the newer local schema. Otherwise, ship it as a store build.
- Every production update is tagged in monitoring with its update ID, group, runtime version and channel, and has uploaded source maps.

## 8. Release Management

- **Versioning:** SemVer for the user-facing `version`:
  | Bump  | When                                                              |
  | ----- | ----------------------------------------------------------------- |
  | MAJOR | Breaking UX/flows, dropping OS versions, incompatible API version |
  | MINOR | New features (regular store release)                              |
  | PATCH | Fix-only store release                                            |
- OTA updates **don't** change `version`. They're tracked by update group ID + message + release notes entry.
- **Release cadence:** a regular store release (e.g. every 2 weeks), cut as `release/x.y` at code freeze. Only `fix` commits land on the release branch, cherry-picked from `main`, or fixed on the branch and merged back.
- **Release documentation:**
  - `CHANGELOG.md`, generated from conventional commits (e.g. release-please), grouped by type, with ticket links.
  - **Store release notes** written for users, in plain language (no ticket IDs or jargon).
  - **Internal release notes**: version, build numbers, runtime version/fingerprint, included SQLite migrations, minimum backend version required, feature flags involved, known issues, rollback plan.
- **Git tags:** `v1.4.0` on the release commit. Hotfixes become `v1.4.1`.
- **Release checklist:** full Jest + full Maestro on production builds, a manual smoke test on real iOS and Android devices, the build validation checklist (`testing-quality.md` section 11), App Privacy and Data safety answers matching `docs/privacy/data-inventory.md` (`app-store-compliance.md` section 3), and monitoring dashboards ready.
- **Phased store rollout:** App Store phased release (7 days) and Play staged rollout (e.g. 10% → 25% → 50% → 100%), with a monitoring review at each step.
- Coordinate the **minimum supported app version** with the backend (force/soft update, `api-data.md` section 12) when a release drops support for old versions.

## 9. Rollback Strategy

- Every release and OTA update has a **written rollback plan** in its PR or release notes, **before** it ships.
- **Rollback triggers** (any of these):
  - Crash-free sessions drop below **99.5%**, or a new top crash appears.
  - API or sync error rate doubles from the baseline.
  - Payment confirmation or check-in failure rate rises.
  - A data integrity or tenant isolation issue, or a security issue (immediate).
- **Options, fastest first:**
  | Situation                                      | Action                                                                                                                                                     |
  | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Feature-specific issue behind a flag           | Turn off the **server-side feature flag** (kill switch)                                                                                                    |
  | Bad OTA update                                 | Pause rollout; **republish the previous known-good update group** to the channel, or roll back to the embedded bundle (`eas update:roll-back-to-embedded`) |
  | Bad store build, still rolling out             | **Halt** App Store phased release / Play staged rollout                                                                                                    |
  | Bad store build, fully released, JS-fixable    | OTA hotfix on that runtime version (staged rollout)                                                                                                        |
  | Bad store build, native issue                  | Expedited hotfix build + submit; request expedited App Store review if critical                                                                            |
  | Critical security/data issue in an old version | Backend force-update (`426 UPGRADE_REQUIRED`) for affected versions                                                                                        |
- Store binaries **can't be un-released**. Keep the ability to roll back with feature flags, staged rollouts and OTA compatibility.
- Local data must survive a rollback: SQLite migrations are forward-only and additive in OTA updates (section 7). Persisted Zustand `migrate` tolerates newer versions. The outbox is never dropped.
- After any rollback: post an incident note (what, impact, timeline, root cause, fix), add a regression test, and update the runbook.
- The release owner is named for every release and is on call during rollout.

## 10. Monitoring

- **Crash and error monitoring** (e.g. `@sentry/react-native` with its Expo config plugin) is initialized in `core/monitoring` before the app renders, and enabled in staging and production.
- Every event is tagged with: environment, app `version`, build number, runtime version, update ID/channel, platform/OS version, opaque `userId`, `tenantId`, and active role. **No personal data** (`redact()`, `security-auth.md` section 9).
- **Source maps** are uploaded for every production build **and** every OTA update, so stack traces are readable. A release without source maps is incomplete.
- Wrap the app and route `ErrorBoundary`s with monitoring capture. `QueryCache`/`MutationCache` `onError` reports normalized `AppError`s, but never `CANCELLED`, and never expected `4xx` validation errors as crashes.
- **Health metrics and alerts:**
  | Metric                                        | Alert threshold (starting point)              |
  | --------------------------------------------- | --------------------------------------------- |
  | Crash-free sessions / users                   | < 99.5% / < 99.0%                             |
  | Android ANR rate                              | > 0.47% (Play vitals bad-behaviour threshold) |
  | API error rate (5xx/network) by endpoint      | 2× baseline                                   |
  | Token refresh failures / forced sign-outs     | Spike vs baseline                             |
  | Sync: dead-letter outbox items, conflict rate | Any dead-letter spike                         |
  | Payment confirmation failures                 | Any increase                                  |
  | Check-in failure reasons distribution         | Unusual shift                                 |
  | Cold start p75 (release)                      | > 2 s budget                                  |
  | OTA update adoption                           | Track per update group                        |
- Performance tracing (app start, navigation, slow screens) is sampled (e.g. 10–20% in production).
- Also watch the platform consoles: App Store Connect / Xcode Organizer (crashes, hangs) and Play Console Android vitals.
- Alerts go to the team channel with an owner. Dashboards per release are reviewed during every phased rollout step.

## 11. Analytics

- All analytics go through `core/analytics` (`track`, `screen`, `identify`, `reset`). Features never import the vendor SDK directly.
- There's a **typed event catalog** (`core/analytics/events.ts`). Untyped or dynamic events are impossible:
  ```ts
  export type AnalyticsEvent =
    | {
        name: "membership_renewal_started";
        props: {
          plan_id: string;
          source: "card" | "reminder" | "expired_banner";
        };
      }
    | {
        name: "membership_renewed";
        props: { plan_id: string; duration_unit: "month" | "year" };
      } // server-confirmed only
    | { name: "class_booked"; props: { class_id: string; days_ahead: number } }
    | {
        name: "check_in_requested";
        props: { method: "member_qr" | "gym_qr" | "manual"; offline: boolean };
      }
    | {
        name: "check_in_confirmed";
        props: { method: "member_qr" | "gym_qr" | "manual" };
      };
  ```
- **Naming:**
  - Event names are `object_action` in `snake_case`, past tense for things that have happened (`class_booked`, `plan_viewed`), and `_started` / `_requested` for intents.
  - Property keys are `snake_case`, with typed values. Use enums instead of free text, and suffix units (`duration_sec`). Money is rupees (`amount`).
  - **Intent vs confirmed:** `*_requested` / `*_started` when the user acts, and `*_confirmed` / past tense **only after server confirmation**. Never fire a success event for a queued or pending operation (`offline-database.md` section 9).
- **Screen views** are tracked automatically from Expo Router using the **route pattern** (`/members/[id]`), never the real path with IDs.
- **Automatic context** on every event: `app_version`, `build`, `update_id`, `platform`, `environment`, `tenant_id` (opaque), `role`.
- **Privacy:**
  - No personal data in events or properties (names, emails, phones, free text, health data, precise location). Identify by opaque `user_id` only.
  - Respect consent: if the user hasn't consented where required (e.g. India's DPDP Act, GDPR for EU users), don't initialize the SDK.
  - Avoid cross-app tracking, so iOS App Tracking Transparency isn't needed. If it ever is, request ATT before tracking.
  - `analytics.reset()` on logout and tenant switch.
- **Revenue and business KPIs** (renewals, payments, attendance) come from **backend data**, not client analytics. Client analytics measures product usage and funnels.
- The event catalog has an owner and is documented (`docs/analytics-events.md`: name, trigger, properties, owner). Adding or changing events requires review. Events are never renamed in place; deprecate the old one and add a new one.
- Development builds log events to the console (through `core/logger`) and send nothing. Staging sends to a staging project or environment.
