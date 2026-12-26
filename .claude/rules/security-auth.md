---
paths:
  - "src/core/**"
  - "src/app/**"
  - "src/features/auth/**"
  - "src/features/profile/**"
  - "src/features/**/fetchers/**"
  - "app.config.ts"
---

# Security & Authentication

Stack: expo-secure-store · expo-web-browser · fetch · TanStack Query · Zustand · Zod · expo-sqlite.
Domain: gym platform. **Tenant = gym.** App accounts live in `dolphin-backend` and have **no roles, gym or permissions yet**. `Super_Admin`, `Gym_Owner` and `Gym_Staff` are roles in `fitmyfeat-backend` (the admin website), not in this app.
Don't build a tenant header, `can()` checks or role route groups.

## Folder layout (extends `architecture.md`)

```
src/core/auth/
├── session.ts          # Session manager: state machine, login/logout, bootstrap
├── session.store.ts    # Zustand: status, user, activeTenantId, permissions (NO tokens)
├── tokens.ts           # In-memory access token + SecureStore refresh token
├── refresh.ts          # Single-flight refresh (uses sendRequest, not apiClient)
├── permissions.ts      # can(), Permission type
├── tenant.ts           # Active tenant, switching, tenant-scoped resets
└── index.ts
src/core/storage/secure.ts   # The ONLY SecureStore wrapper
src/core/logger/redact.ts    # Redaction for logs & crash reports
src/features/auth/           # Login/register/forgot-password screens + mutations (UI only)
```

`core/auth` owns session logic, so `core/api` interceptors can use it without importing a feature.

## 1. Secure Storage

- Sensitive values go **only** in `expo-secure-store` (iOS Keychain / Android Keystore), through `core/storage/secure.ts`. Never import `expo-secure-store` anywhere else.
  | Value                             | Storage                                             |
  | --------------------------------- | --------------------------------------------------- |
  | Refresh token                     | SecureStore                                         |
  | Access token                      | **Memory only** (re-obtained via refresh on launch) |
  | DB encryption key                 | SecureStore                                         |
  | Device/session ID                 | SecureStore                                         |
  | User profile, tenant, permissions | Zustand (memory) + SQLite cache, **never tokens**   |
  | Preferences                       | `expo-sqlite/kv-store`                              |
- Never store tokens, passwords, OTPs or card data in AsyncStorage, kv-store, SQLite (unencrypted), Zustand `persist`, TanStack Query cache, files, or logs.
- Use device-only accessibility. Never sync tokens via iCloud or backups:
  ```ts
  const OPTIONS: SecureStore.SecureStoreOptions = {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY, // allows background refresh after first unlock
  };
  ```
- SecureStore values must stay small (≤ 2 KB). Store tokens and keys only, never JSON blobs.
  - **One exception:** the answers of profile setup that the backend doesn't have yet (`profile_answers`, only through `features/profile/services/unsavedStorage.service.ts`). They can hold health details, and nothing else in the app is encrypted. They stay under 2 KB (a test checks it), belong to one user id, and are removed as soon as they are saved, on sign-out, and when another user signs in. Ask before adding another exception.
- **iOS reinstall:** Keychain entries survive an app uninstall. On first launch, check a kv-store `installId` marker (which _is_ removed on uninstall). If it's missing, wipe all SecureStore keys before bootstrapping.
- Android: set `android.allowBackup: false` in `app.config.ts`.
- The app is phone only. SecureStore doesn't work on web, so never add a `localStorage` fallback for tokens.
- Optional biometric app lock (`expo-local-authentication`) unlocks the app UI. It doesn't replace server authentication.

## 2. Authentication

- **One session manager** (`core/auth/session.ts`) owns login, logout, bootstrap, refresh, tenant switch and expiry. Screens call `useLogin()` / `useLogout()` from `features/auth`, which delegate to it. No auth logic anywhere else.
- The session is a typed state machine:
  ```ts
  type SessionState =
    | { status: "bootstrapping" }
    | { status: "signedOut"; reason?: "logout" | "expired" | "revoked" }
    | {
        status: "signedIn";
        user: SessionUser;
        activeTenantId: string | null; // null until the account is linked to a gym
        permissions: Permission[]; // empty until the backend returns permissions
      };
  ```
- **Bootstrap** (behind the splash screen): read the refresh token, refresh to get an access token, then read `GET /auth/session`. Never render protected routes during `bootstrapping`.
  | Result | State |
  | --- | --- |
  | No refresh token stored | `signedOut` |
  | Refresh succeeds | `signedIn` |
  | `NETWORK` / `TIMEOUT` / `SERVER` / `RATE_LIMITED`, and a cached user exists | `signedIn` offline and read-only. Retry on reconnect. **Don't sign out.** |
  | The server rejects the token (section 3 table) | `signedOut` with the reason |
- Guard routes in layouts with Expo Router `Stack.Protected` / `<Redirect />` based on `status` and permissions (see section 4). Never put guards inside screens.
- Login methods:
  - Email/password over HTTPS only. The password is never stored or logged, and it's cleared from form state after submit.
  - OAuth / social login uses the **Authorization Code + PKCE** flow in the system browser (`expo-auth-session` / `WebBrowser.openAuthSessionAsync`). Never use embedded WebViews for credentials, and never use the implicit flow.
  - If any third-party social login is offered on iOS, Sign in with Apple must also be offered (App Store requirement).
  - OTP / magic links: the backend enforces single-use and short TTL. Deep-link callbacks are validated (section 7).
- **Logout** (user-initiated):
  1. Warn about unsynced outbox entries (see `offline-database.md`).
  2. While the access token is still valid (refresh first if it has expired): unregister the push token, **then** `POST /auth/logout`. Both are best effort, with a short timeout. Unregistering after logout fails, because the session is already revoked.
  3. **Always** wipe locally, even if the network call fails: tokens, `queryClient.clear()`, user-scoped stores, the tenant DB.
  4. Navigate with `router.replace` to login.
- Cached data alone never signs anyone in. Offline access needs a stored refresh token that the server has **not** rejected.

### Auth API contract (`dolphin-backend`, `/v1/auth`)

Source of truth: `dolphin-backend/openapi/v1.json`. Check it before changing auth code.

- Endpoints: `register`, `verify-email`, `resend-verification`, `login`, `refresh`, `session` (GET), `logout`, `logout-all`, `forgot-password`, `reset-password`. The profile of the signed-in user is `GET` and `PATCH /me/profile` (`features/profile`). There is no account-deletion endpoint yet.
- Fields are **camelCase**. Success is `{ success: true, message, data }`. Errors are `{ success: false, error: { code, message, fields?, requestId? } }`.
- **Register does not sign the user in.** They must open the email link (valid 30 minutes) first. Login before that returns `403` `EMAIL_NOT_VERIFIED`: show "Check your email" with a Resend button.
- Login sends optional `device: { deviceId, platform, appVersion }`. `logout` and `logout-all` need a JSON body of `{}` and a valid access token.
- Passwords are 12 to 128 characters with no other rules. Never trim them.
- `forgot-password` and `resend-verification` always return success. Never tell the user whether the email exists.
- Reset password signs out every session and returns no tokens. Send the user to login.
- **Email links must bring the user back to the app** (decided). The link opens a small web page, which opens the app with the token, and the app calls `verify-email` or `reset-password`. Not built yet: the backend currently links to `/verify-email` and `/reset-password` on `FRONTEND_URL`. Treat the token as a secret: validate it, never log it, and never keep it after use.

## 3. Token Refresh

- Tokens:
  - Short-lived **access token** (15 min by default), in memory. Schedule refreshes from `accessTokenExpiresAt` in the response.
  - **Refresh token** in SecureStore. **Rotated on every refresh.** Reusing an old one after the 10-second grace window revokes the session.
  - A session ends **30 days after login** (`refreshTokenExpiresAt`). Refreshing does not extend it, so the user signs in again after that.
- **Proactive refresh:** before a request, if `accessTokenExpiresAt` is within `TOKEN_REFRESH_MARGIN_SEC` (60s), refresh first. **Never trust token claims client-side for authorization.**
- **Reactive refresh:** on a `401` `SESSION_EXPIRED` or `INVALID_TOKEN` from a **protected** endpoint, refresh once and retry the original request once. The backend uses `SESSION_EXPIRED` for an expired access token, so it does **not** mean "sign out" unless `/auth/refresh` itself returns it.
- Never refresh on a `401` from the public endpoints (`/auth/login`, `/auth/register`, `/auth/refresh`…). A `401` `INVALID_CREDENTIALS` is a wrong password.
- **Lost response:** if `/auth/refresh` fails with `NETWORK` or `TIMEOUT`, retry it **once, immediately**, with the same token. Keep the refresh timeout at 4 seconds, so the retry still falls inside the window. Inside the 10-second window the server returns the same new pair.
- **Single-flight:** only one refresh at a time. Concurrent requests wait on the same promise:
  ```ts
  let refreshPromise: Promise<string> | null = null;

  export function refreshAccessToken(): Promise<string> {
    refreshPromise ??= doRefresh().finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }
  ```
- The refresh call uses `sendRequest` from `core/api/http.ts`, **not `apiClient`**, so a failing refresh can't trigger another refresh.
- Save the rotated refresh token to SecureStore **before** resolving the refresh promise. If saving fails, treat the session as expired.
- On app foreground, refresh proactively if the token is near expiry. In background tasks, refresh only if needed, using `AFTER_FIRST_UNLOCK` accessibility.
- When the refresh itself fails, distinguish the cause:
  | Response                                 | Action                                                                  |
  | ---------------------------------------- | ----------------------------------------------------------------------- |
  | `NETWORK` / `TIMEOUT` / `5xx` / `429`    | Keep the session, stay offline-capable, retry later. **Don't log out.** |
  | `401` `SESSION_EXPIRED`, `400` `INVALID_TOKEN` | Session expired → section 11                                      |
  | `401` `SESSION_REVOKED`, `403` `ACCOUNT_SUSPENDED` / `ACCOUNT_DELETED` / `EMAIL_NOT_VERIFIED` | Session revoked → section 11 |
- Never put tokens in URLs, query strings, deep links, navigation params, analytics or logs.

## 4. Authorization

The backend decides access on every request. The app has no roles or permissions yet, so the only check is signed in or not, in route layouts. On a `403`, show "You don't have access to this" and don't retry. Before adding permissions, read `docs/rules-later/gym-access.md`.

## 5. Multi-Tenant Security

The app has no gym data yet. Before adding any, read `docs/rules-later/gym-access.md`: it covers query keys, database files, and keeping gyms apart. Until then, personal data belongs to one user and is cleared on logout.

## 6. Backend Validation

- **Every sensitive operation is validated and authorized on the backend.** Client validation is for UX only. Assume the client is compromised.
- These are server-only decisions. The client sends **intent + identifiers**, never computed outcomes:
  | Operation                   | Client sends                           | Server decides                                     |
  | --------------------------- | -------------------------------------- | -------------------------------------------------- |
  | Purchase / renew membership | `planId`, `idempotencyKey`             | Price, discounts, taxes, eligibility               |
  | Book class                  | `classId`                              | Capacity, credits, membership validity, waitlist   |
  | Check-in                    | Signed pass token / `memberId` (staff) | Validity, entitlement, duplicate check, timestamp  |
  | Edit member                 | `memberId`, changed fields             | Permission, tenant ownership, field-level rules    |
  | Cancel booking              | `bookingId`                            | Ownership/permission, cancellation window, refunds |
- Never send prices, totals, credit balances, roles, tenant ownership or timestamps as authoritative values.
- Assume every ID can be tampered with. The backend checks object-level access (no IDOR). The client never "hides" other users' IDs as a security measure.
- Every financial or state-changing mutation sends an `Idempotency-Key` to prevent double-charging or double-booking on retries.
- Payments go through the payment provider's native SDK or hosted flow. Card data never touches app code, logs or the app's backend.

## 7. Input Sanitization

- **Every untrusted input is validated with Zod** at the point it enters the app:
  | Source                                                     | Validation                                               |
  | ---------------------------------------------------------- | -------------------------------------------------------- |
  | Form input                                                 | RHF + `zodResolver`: `.trim()`, `.max()`, formats, enums |
  | Deep links / Expo Router params                            | `safeParse` in route file; reject unknown shapes         |
  | Push notification `data`                                   | `safeParse` before routing                               |
  | QR codes scanned (staff check-in)                          | Strict format check; server verifies signature           |
  | API responses                                              | `api-data.md` section 11                                |
  | Tenant/user-generated content (names, bios, announcements) | Treat as plain text                                      |
- Normalize input before validating: trim, lowercase emails, phone numbers in E.164, Unicode NFC for names. Set explicit length limits on every text field (e.g. name ≤ 100, bio ≤ 500).
- Sanitize credentials on the client as little as possible. Never trim or alter passwords; only enforce length and policy.
- **Rendering:** RN `<Text>` doesn't interpret HTML. Never render untrusted HTML or Markdown as rich content without a sanitizing renderer. If `react-native-webview` is ever added: allowlist `originWhitelist`, disable `javaScriptEnabled` unless required, and never `injectJavaScript` with untrusted data.
- **URLs:** open only `https:` URLs on allowlisted domains (`shared/utils/url.ts` `isSafeUrl`) with `WebBrowser` / `Linking`. Reject `javascript:`, `data:`, `file:` and unknown schemes.
- **Files / images:** check MIME type and size on the client (`MAX_UPLOAD_BYTES`), strip EXIF location from photos where possible, and rely on the server to re-validate.
- SQL is always parameterized (see `offline-database.md`). No `eval`, `new Function`, or dynamic `require` with input.

## 8. Secrets Management

- **Everything in the app bundle is public.** `EXPO_PUBLIC_*` variables, `app.config.ts` `extra`, and JS constants can all be extracted from the binary.
- Allowed in the app: API base URL, public / publishable keys (payment publishable key, maps key restricted by bundle ID/SHA, crash-reporting DSN), feature flags.
- **Never in the app:** private API keys, payment secret keys, database credentials, JWT signing secrets, admin tokens, third-party service secrets. Calls that need a secret go through **the backend**.
- Env handling:
  - `.env*` files are gitignored. Commit `.env.example` with placeholder values only.
  - `core/config/env.ts` validates required `EXPO_PUBLIC_*` vars with Zod at startup and fails fast.
  - Build-time secrets (signing keys, store credentials, `google-services.json`, `GoogleService-Info.plist`) live in **EAS environment variables / file secrets**, never in git.
- Never commit keystores, `.p8`/`.p12`/`.mobileprovision`, service account JSON, or real credentials in tests and fixtures.
- Secret scanning (e.g. gitleaks) runs in pre-commit and CI. A leaked secret is **rotated immediately**; removing it from git history isn't enough.
- Restrict platform keys (maps, push, analytics) by bundle ID / package name + signing certificate where the provider supports it.

## 9. Sensitive Logging

- All logging goes through `core/logger`. No `console.*` in committed code.
- **Never log:** passwords, OTPs, access or refresh tokens, `Authorization` headers, cookies, session IDs, encryption keys, payment data, full request/response bodies, government IDs, health data, precise location, or QR pass tokens.
- **Personal data** (names, emails, phones, DOB, addresses, photos, attendance details) is never logged in clear text. Use opaque IDs (`memberId`, `tenantId`, `requestId`).
- `redact()` deep-scrubs these keys before anything is logged or reported:
  `password, token, accessToken, refreshToken, authorization, cookie, otp, code, secret, cardNumber, cvv, email, phone, dob, address, qr, pass`.
- Crash reporting / monitoring:
  - Scrub in `beforeSend` / `beforeBreadcrumb` with `redact()`.
  - Don't attach request bodies, headers or screenshots of sensitive screens.
  - Identify users by opaque `userId` + `tenantId` only.
- Analytics events contain no personal data or free text, only event names, opaque IDs and non-sensitive properties.
- Production logging level is `warn` and above. Debug logs are stripped or disabled in release builds.
- Sensitive screens (check-in QR, payment, member personal details for staff) use `expo-screen-capture` to block screenshots/recording on Android and hide content in the app switcher, where required.

## 10. Secure Networking

- **HTTPS only** in staging and production. `env.ts` rejects a non-`https://` `EXPO_PUBLIC_API_URL` when `APP_ENV !== 'development'`.
- Keep platform protections:
  - iOS: never add `NSAllowsArbitraryLoads` or ATS exceptions for production domains.
  - Android: no cleartext traffic in release builds. Cleartext is only allowed for local dev (Metro) in debug.
- The interceptor attaches `Authorization` **only** when the request URL matches the API base origin. Tokens are never sent to third-party domains, CDNs or image hosts.
- Never put sensitive data in query strings or URL paths (tokens, emails, phone numbers). Use the request body or headers.
- Set a timeout on every request (`api-data.md`). Never disable TLS verification in any environment.
- **Certificate pinning** (optional, decided per release): if used, pin public-key hashes with **at least one backup pin**, have a rotation plan, and make it configurable so a certificate change can't lock users out. It needs a native module + dev build.
- WebSockets / real-time connections use `wss://` and authenticate with a short-lived token obtained over HTTPS, never a long-lived token in the URL.

## 11. Session Expiration

- Handle each end-of-session case explicitly:
  | Case                                                                        | Detection                          | Action                                                                                          |
  | --------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
  | Access token expired | `accessTokenExpiresAt` margin / 401 `SESSION_EXPIRED` on a protected endpoint | Silent refresh (section 3). User notices nothing |
  | Refresh token expired / invalid | `/auth/refresh` → 401 `SESSION_EXPIRED` or 400 `INVALID_TOKEN` | **Expired**: sign out, message "Your session has expired. Please sign in again." |
  | Session revoked (password change, logout-all, reuse detected) | 401 `SESSION_REVOKED` | **Revoked**: immediate sign out, message "You've been signed out for security reasons." |
  | Removed from tenant / tenant suspended                                      | 403 `TENANT_ACCESS_REVOKED`        | Remove tenant locally (cache, DB, outbox for that tenant), switch to another tenant or sign out |
  | Account suspended / deleted | 403 `ACCOUNT_SUSPENDED` / `ACCOUNT_DELETED` | Sign out. Wipe all local data for the user only when deleted |
  | Offline with expired access token                                           | Refresh fails with `NETWORK`       | Stay signed in, offline read-only, retry refresh on reconnect                                   |
- **Forced sign-out procedure** (expired or revoked):
  1. Cancel in-flight queries and stop the sync engine.
  2. Clear tokens and the in-memory session.
  3. `queryClient.clear()` and reset user-scoped stores.
  4. **Keep** the unsynced outbox, encrypted and keyed to `userId + tenantId`, so it can sync if **the same user** signs back in. Wipe it if a different user signs in.
  5. `router.replace('/login')` with the reason and a `returnTo` path. After re-login, return the user there if they're still authorized.
- Show **one** expiry message, even if many requests fail at the same time (the single-flight refresh guarantees this).
- **Idle timeout for staff roles** on shared front-desk devices: lock after `STAFF_IDLE_TIMEOUT_MIN` (e.g. 15 min) of inactivity, or on background, and require re-authentication (PIN/biometric + server check). Members stay signed in for up to 30 days per login (section 3), with optional biometric app lock.
- **Step-up authentication** (re-enter password or biometric + server re-verification) is required for high-risk actions: changing email or password, payment methods, account deletion, and staff actions on member billing.
- Server-side revocation must take effect on the next request or refresh. The client never extends a session on its own.
