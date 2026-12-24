---
description: Security & authentication — SecureStore, session management, token refresh, RBAC, multi-tenant isolation, backend validation, input sanitization, secrets, logging, networking, session expiration
alwaysApply: true
---

# Security & Authentication

Stack: expo-secure-store · expo-web-browser · Axios · TanStack Query · Zustand · Zod · expo-sqlite.
Domain: multi-tenant gym platform. **Tenant = gym (organization)**, optionally with locations. Roles: `member`, `trainer`, `front_desk`, `gym_admin`, `owner`.

## Folder layout (extends `architecture.mdc`)

```
src/core/auth/
├── session.ts          # Session manager: state machine, login/logout, bootstrap
├── session.store.ts    # Zustand: status, user, activeTenantId, permissions (NO tokens)
├── tokens.ts           # In-memory access token + SecureStore refresh token
├── refresh.ts          # Single-flight refresh (bare axios instance, no interceptors)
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
- **iOS reinstall:** Keychain entries survive an app uninstall. On first launch, check a kv-store `installId` marker (which _is_ removed on uninstall). If it's missing, wipe all SecureStore keys before bootstrapping.
- Android: set `android.allowBackup: false` in `app.config.ts`.
- SecureStore isn't available on web. The wrapper must fail closed (no persistence) on web, never fall back to `localStorage` for tokens.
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
        activeTenantId: string;
        permissions: Permission[];
      };
  ```
- **Bootstrap** (behind the splash screen): read the refresh token, refresh to get an access token, fetch `/me` (user, tenant memberships, roles, permissions), and set `signedIn`. Any failure goes to `signedOut`. Never render protected routes during `bootstrapping`.
- Guard routes in layouts with Expo Router `Stack.Protected` / `<Redirect />` based on `status` and permissions (see section 4). Never put guards inside screens.
- Login methods:
  - Email/password over HTTPS only. The password is never stored or logged, and it's cleared from form state after submit.
  - OAuth / social login uses the **Authorization Code + PKCE** flow in the system browser (`expo-auth-session` / `WebBrowser.openAuthSessionAsync`). Never use embedded WebViews for credentials, and never use the implicit flow.
  - If any third-party social login is offered on iOS, Sign in with Apple must also be offered (App Store requirement).
  - OTP / magic links: the backend enforces single-use and short TTL. Deep-link callbacks are validated (section 7).
- **Logout** (user-initiated):
  1. Warn about unsynced outbox entries (see `offline-database.mdc`).
  2. Make a best-effort `POST /auth/logout` (revoke the refresh token) and unregister the push token.
  3. **Always** wipe locally, even if the network call fails: tokens, `queryClient.clear()`, user-scoped stores, the tenant DB.
  4. Navigate with `router.replace` to login.
- Never decide authentication state from cached data alone. Without a valid refresh, the user isn't signed in.

## 3. Token Refresh

- Tokens:
  - Short-lived **access token** (~5–15 min), in memory.
  - **Refresh token** in SecureStore. **Rotated on every refresh** (the server issues a new one and invalidates the old). The backend detects reuse and revokes the whole token family when a reused token is presented.
- **Proactive refresh:** before a request, if the access token expires within `TOKEN_REFRESH_MARGIN_SEC` (60s), refresh first. Decode `exp` from the JWT payload for scheduling only. **Never trust or verify claims client-side for authorization.**
- **Reactive refresh:** on a `401` with an expired-token code, refresh once and retry the original request once.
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
- The refresh call uses a **bare Axios instance without interceptors**, so a failing refresh can't trigger another refresh.
- Save the rotated refresh token to SecureStore **before** resolving the refresh promise. If saving fails, treat the session as expired.
- On app foreground, refresh proactively if the token is near expiry. In background tasks, refresh only if needed, using `AFTER_FIRST_UNLOCK` accessibility.
- When the refresh itself fails, distinguish the cause:
  | Response                                 | Action                                                                  |
  | ---------------------------------------- | ----------------------------------------------------------------------- |
  | `NETWORK` / `TIMEOUT`                    | Keep the session, stay offline-capable, retry later. **Don't log out.** |
  | `401` / `invalid_grant` / reuse detected | Session expired → section 11                                            |
  | `403` revoked / account disabled         | Session revoked → section 11                                            |
- Never put tokens in URLs, query strings, deep links, navigation params, analytics or logs.

## 4. Authorization

- **The backend enforces authorization for every request.** Client-side checks exist only to **show or hide UI and guide navigation**. They are never a security boundary.
- Permissions come from the server (`/me`, refreshed on login, tenant switch, app foreground, and on a `403` with a `PERMISSIONS_CHANGED` code). Never derive them from a role name in client code.
- Check **permissions, not roles**:
  ```ts
  // ❌ if (user.role === 'gym_admin' || user.role === 'owner')
  // ✅ if (can('members:edit'))
  export type Permission =
    | "members:view"
    | "members:edit"
    | "attendance:check_in_others"
    | "classes:manage"
    | "bookings:cancel_any"
    | "billing:view"
    | "reports:view";
  ```
  - `can(permission)` / `useCan(permission)` are exported from `core/auth/permissions.ts`.
  - One `<Can permission="members:edit">` component for conditional UI.
- Route groups per experience, each guarded in its `_layout.tsx`:
  ```
  src/app/(app)/(member)/...   → guard: signedIn
  src/app/(app)/(staff)/...    → guard: can('staff:access')
  src/app/(app)/(admin)/...    → guard: can('admin:access')
  ```
  A deep link into an unauthorized route redirects to the user's home with a message. It never renders and then hides the screen.
- **Hide** actions the user can never perform. **Disable with an explanation** when it's temporary (e.g. membership frozen).
- Requests never send a role, permission or "isAdmin" flag for the server to trust. The server gets identity from the token only.
- Handle `403 FORBIDDEN` responses gracefully: show "You don't have access to this", refresh permissions, and never retry.

## 5. Multi-Tenant Security

- **Tenant isolation is enforced by the backend.** Every request is scoped by the server to a tenant the authenticated user actually belongs to. The client keeps tenants apart locally and never relies on itself for isolation.
- Active tenant:
  - Lives in `session.store` (`activeTenantId`), chosen from the user's server-provided tenant memberships.
  - Sent on every request via the interceptor (e.g. `X-Tenant-Id`), or embedded in a tenant-scoped access token obtained on switch, depending on backend design. The server **must** verify membership. The client never assumes its header is trusted.
  - Never chosen from deep links, push payloads or user input without checking it against the user's memberships.
- **Client-side isolation:**
  - Every tenant-scoped TanStack Query key starts with the tenant: `['tenant', tenantId, 'members', ...]`.
  - **One SQLite database per (user, tenant)**: `fitmyfeat_<userId>_<tenantId>.db`, each with its own encryption key. Never mix tenants in one database.
  - Outbox entries carry `tenantId` and are sent only under that tenant's context.
  - Tenant-scoped Zustand stores reset on tenant switch.
- **Tenant switch** (`core/auth/tenant.ts`):
  1. Flush or keep pending outbox entries for the current tenant (never send them under the new tenant).
  2. `queryClient.cancelQueries()`, then remove all queries for the previous tenant.
  3. Reset tenant-scoped stores and close the current tenant DB.
  4. Obtain tenant context (new token or header), fetch permissions, and open the new tenant DB.
  5. `router.replace` to the new tenant's home.
- Server responses must belong to the active tenant. If a response's `tenantId` doesn't match the active tenant (e.g. a late response after a switch), **discard it** and don't cache it.
- Tenant branding (name, logo, colors, announcements) is untrusted content: render it as plain text, use only HTTPS image URLs, and never execute or inject it.
- Push notifications include `tenantId`. If it differs from the active tenant, prompt to switch. Never show another tenant's data in the current context.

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
  | API responses                                              | `api-data.mdc` section 11                                |
  | Tenant/user-generated content (names, bios, announcements) | Treat as plain text                                      |
- Normalize input before validating: trim, lowercase emails, phone numbers in E.164, Unicode NFC for names. Set explicit length limits on every text field (e.g. name ≤ 100, bio ≤ 500).
- Sanitize credentials on the client as little as possible. Never trim or alter passwords; only enforce length and policy.
- **Rendering:** RN `<Text>` doesn't interpret HTML. Never render untrusted HTML or Markdown as rich content without a sanitizing renderer. If `react-native-webview` is ever added: allowlist `originWhitelist`, disable `javaScriptEnabled` unless required, and never `injectJavaScript` with untrusted data.
- **URLs:** open only `https:` URLs on allowlisted domains (`shared/utils/url.ts` `isSafeUrl`) with `WebBrowser` / `Linking`. Reject `javascript:`, `data:`, `file:` and unknown schemes.
- **Files / images:** check MIME type and size on the client (`MAX_UPLOAD_BYTES`), strip EXIF location from photos where possible, and rely on the server to re-validate.
- SQL is always parameterized (see `offline-database.mdc`). No `eval`, `new Function`, or dynamic `require` with input.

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
- Set a timeout on every request (`api-data.mdc`). Never disable TLS verification in any environment.
- **Certificate pinning** (optional, decided per release): if used, pin public-key hashes with **at least one backup pin**, have a rotation plan, and make it configurable so a certificate change can't lock users out. It needs a native module + dev build.
- WebSockets / real-time connections use `wss://` and authenticate with a short-lived token obtained over HTTPS, never a long-lived token in the URL.

## 11. Session Expiration

- Handle each end-of-session case explicitly:
  | Case                                                                        | Detection                          | Action                                                                                          |
  | --------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
  | Access token expired                                                        | `exp` margin / 401 `TOKEN_EXPIRED` | Silent refresh (section 3). User notices nothing                                                |
  | Refresh token expired / invalid                                             | Refresh → 401 / `invalid_grant`    | **Expired**: sign out, message "Your session has expired. Please sign in again."                |
  | Session revoked (password change, logout-all, admin action, reuse detected) | 401/403 `SESSION_REVOKED`          | **Revoked**: immediate sign out, message "You've been signed out for security reasons."         |
  | Removed from tenant / tenant suspended                                      | 403 `TENANT_ACCESS_REVOKED`        | Remove tenant locally (cache, DB, outbox for that tenant), switch to another tenant or sign out |
  | Account disabled / deleted                                                  | 403 `ACCOUNT_DISABLED`             | Sign out + wipe all local data for the user                                                     |
  | Offline with expired access token                                           | Refresh fails with `NETWORK`       | Stay signed in, offline read-only, retry refresh on reconnect                                   |
- **Forced sign-out procedure** (expired or revoked):
  1. Cancel in-flight queries and stop the sync engine.
  2. Clear tokens and the in-memory session.
  3. `queryClient.clear()` and reset user-scoped stores.
  4. **Keep** the unsynced outbox, encrypted and keyed to `userId + tenantId`, so it can sync if **the same user** signs back in. Wipe it if a different user signs in.
  5. `router.replace('/login')` with the reason and a `returnTo` path. After re-login, return the user there if they're still authorized.
- Show **one** expiry message, even if many requests fail at the same time (the single-flight refresh guarantees this).
- **Idle timeout for staff roles** on shared front-desk devices: lock after `STAFF_IDLE_TIMEOUT_MIN` (e.g. 15 min) of inactivity, or on background, and require re-authentication (PIN/biometric + server check). Members get long-lived sessions with optional biometric app lock.
- **Step-up authentication** (re-enter password or biometric + server re-verification) is required for high-risk actions: changing email or password, payment methods, account deletion, and staff actions on member billing.
- Server-side revocation must take effect on the next request or refresh. The client never extends a session on its own.
