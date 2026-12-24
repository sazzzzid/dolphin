# E2E Tests, Build Checks & CI

Sections 4 and 11 of `testing-quality.md`, kept here until the first build. Section numbers are unchanged.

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
  - Bundle size and cold start are within budget (`animation-performance.md` section 14).
- OTA updates go out only to builds with a matching `runtimeVersion`, and are tested on a preview channel before production.

## CI pipeline (per PR)

```
pnpm install --frozen-lockfile
 → prettier --check .
 → pnpm run lint --max-warnings 0
 → pnpm run typecheck
 → pnpm test --ci --coverage
 → npx expo install --check && pnpm run doctor        (if deps changed)
 → eas build --profile preview (if native changed) → maestro smoke
```
