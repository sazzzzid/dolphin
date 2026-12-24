# Gym Access: Permissions & Tenants

Sections 4 and 5 of `security-auth.md`, kept here until the app has gym data. Section numbers are unchanged, so references to `security-auth.md` section 4 or 5 mean this file.

## 4. Authorization

- **The backend enforces authorization for every request.** Client-side checks exist only to **show or hide UI and guide navigation**. They are never a security boundary.
- Permissions come from the server (`/me`, refreshed on login, tenant switch, app foreground, and on a `403` with a `PERMISSIONS_CHANGED` code). Never derive them from a role name in client code.
- Check **permissions, not roles**:
  ```ts
  // ❌ if (user.role === 'Gym_Owner')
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
  - Every **gym-scoped** TanStack Query key starts with the tenant: `['tenant', tenantId, 'members', ...]`. Personal data (`['workouts', ...]`) has no tenant prefix and is cleared on logout.
  - **SQLite files:** personal data (workouts, food, weight) in `fitmyfeat_<userId>.db`. Gym data in one file per (user, tenant): `fitmyfeat_<userId>_<tenantId>.db`. Each file has its own encryption key. Never mix two users or two gyms in one file.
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
