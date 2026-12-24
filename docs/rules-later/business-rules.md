# FitMyFeat Business Rules

The **backend owns every business rule**. The mobile app displays server state, collects user intent, validates for UX, and never makes authoritative business decisions.
Related: `security-auth.md` (auth, RBAC, tenant isolation mechanics), `offline-database.md` (offline safety), `api-data.md` (contracts, errors).

**Status:** the app has login only. The gym features below are **future goals**. Follow these rules when one is started, but don't build or scaffold any of them unprompted.

**Systems:** `fitmyfeat-backend` owns gyms, members, plans, payments and attendance, and gym owners manage them on the `fitmyfeat` website. `dolphin-backend` owns app accounts. The two aren't connected yet, so **never invent an endpoint that joins them**.

## Domain glossary

| Term            | Meaning                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------- |
| **Platform**    | FitMyFeat itself; operated by super admins                                                         |
| **Gym**         | A tenant. Has exactly one owner, its own plans, members, trainers, settings, timezone and currency |
| **Gym staff**   | A `Gym_Staff` account with a title: `trainer`, `reception` or `accountant`. "Trainer" below means this title |
| **User**        | A person with one app account. Can be a member of more than one gym                              |
| **Member**      | A user's membership relationship with one gym (member profile is per gym)                          |
| **Plan**        | A gym's membership product definition (duration, price, benefits, policies)                        |
| **Membership**  | A specific assignment of a plan to a member for a period; has its own lifecycle                    |
| **Payment**     | A financial transaction record (charge, refund, adjustment)                                        |
| **Attendance**  | A server-confirmed check-in record                                                                 |
| **Audit event** | An immutable record of a sensitive operation                                                       |

## 1. Gym Ownership

- Every gym has **exactly one owner** (`Gym_Owner`) at all times. A gym without an owner is an invalid state. If the API returns one, show a support/error state; don't crash or offer workarounds.
- Ownership changes only through an explicit **ownership transfer**, a server-side operation. The backend has no transfer endpoint yet, so don't build this flow until it does. It requires:
  - step-up authentication by the current owner (or a super admin action),
  - the new owner accepting it (if the backend flow requires it),
  - an audit event (section 11).
- The app never offers "leave gym", "remove my role" or "delete account" to an owner without first completing the transfer flow. The backend rejects it with a domain error code (e.g. `OWNER_TRANSFER_REQUIRED`), which the app handles with guidance.
- An owner has **exactly one gym** (`Gym.ownerId` is unique in the backend).
- Gym creation, suspension and deletion are platform operations (super admin / onboarding flow), never side effects of other actions.

## 2. Tenant Isolation

- Data visibility depends on role, **within the active gym only**:
  | Role          | Can see                                                                                                                                                |
  | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `member`      | Own profile, own memberships, own payments/receipts, own attendance, own bookings, gym public info (plans, schedule, announcements)                    |
  | `Gym_Staff`     | Above (if also a member) + assigned classes, members assigned to them / attending their classes (limited profile fields), attendance for their classes |
  | `Gym_Owner`   | All members, memberships, payments, attendance, plans, trainers, reports, audit log **for their own gym**                                           |
  | `Super_Admin` | Cross-tenant platform data, via platform tooling only, every access audited                                                                            |
- A member who belongs to several gyms sees each gym separately. Their data **never** aggregates across gyms. The only cross-gym view is the list of gyms they belong to.
- Trainers and owners see **only the fields their role needs**. For example, trainers don't see member payment data or full contact details unless the backend explicitly returns them.
- Never cache, display or prefetch data from one gym while another gym is active. Late responses from another tenant are discarded (`security-auth.md` section 5).

## 3. Membership Integrity

- Memberships are **historical records, never overwritten**. Every change creates a new record or event, linked to the previous one:
  | Action              | Result                                                            |
  | ------------------- | ----------------------------------------------------------------- |
  | Assign plan         | New membership                                                    |
  | Renew               | New membership period linked via `previousMembershipId`           |
  | Upgrade / downgrade | New membership; previous ends per backend proration rules         |
  | Freeze / unfreeze   | Freeze event; validity extended by backend                        |
  | Cancel              | Status change + cancellation event with reason                    |
  | Correction          | Backend adjustment event with reason, never an edit of past dates |
- Membership status (from the server, display only):
  ```ts
  export const MEMBERSHIP_STATUS = {
    PENDING_PAYMENT: "pending_payment",
    SCHEDULED: "scheduled", // starts in the future
    ACTIVE: "active",
    FROZEN: "frozen",
    EXPIRED: "expired",
    CANCELLED: "cancelled",
  } as const;
  ```
  Unknown future statuses fall back to a safe display (`.catch('unknown')`), never to `active`.
- A membership stores a **snapshot of the plan terms** at purchase time (price, duration, benefits). Later plan edits never change existing memberships. The app displays the membership's own snapshot, not the current plan definition.
- The app never edits `startDate`, `endDate`, `status` or `credits` directly. It sends intent (`renew`, `freeze`, `cancel` with a reason), and the server returns the new state.
- Show membership history as a timeline (assigned → renewed → frozen → …) from the server. Never rebuild it locally.

## 4. Payment Integrity

- Financial records are **append-only**. Nothing is deleted, and amounts are never edited.
  - Mistakes are corrected with **new records**: refund, credit note, adjustment or void. Each has a **mandatory reason** and the actor.
- **Never silently modify financial data:** no client-side recalculation that changes displayed totals, no hidden discounts, no rounding differences. Every displayed amount comes from the server.
- Money representation:
  - **Rupees (INR) with at most 2 decimals, as a JSON number**: `499.5` is ₹499.50. Never paise, never a decimal string, and never `* 100` or `/ 100` conversions. This matches `fitmyfeat-backend`.
  - Field names have no unit suffix: `price`, `amount`, `totalAmount`.
  - No arithmetic on money in the app. Totals come from the server.
  - Formatting only, through `fmt.money()` (`i18n-formatting.md` section 5).
- Payment status comes **only from the server** (and from the server's provider webhooks):
  `pending → succeeded | failed | cancelled`, plus `refunded` / `partially_refunded`.
  - A client-side payment SDK callback **isn't** confirmation. After checkout, show "Confirming payment…" and poll or refetch until the server reports a final status.
- Every payment mutation sends an `Idempotency-Key`. Retrying after a timeout first checks status (`offline-database.md` section 9).
- Manual or offline payments (cash/UPI recorded by the owner): only if the owner has permission. They need an amount, method and reference, are audited, and can't be edited afterwards, only voided with a reason.
- Receipts and invoices are generated by the server. The app displays or downloads them and never generates financial documents.
- Payment operations are **never** queued offline.

## 5. Attendance Validation

- **Every check-in is validated by the backend.** The app sends the intent; the server decides:
  | Method                           | App sends                    | Server validates                                                                             |
  | -------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
  | Owner/trainer scans member QR    | Member's signed pass token   | Signature, expiry, tenant, membership valid now, not frozen, duplicate window, opening hours |
  | Member scans gym QR              | Gym/location token + session | Same + location belongs to member's gym                                                      |
  | Manual check-in by owner/trainer | `memberId` + reason          | Permission + same rules; flagged as manual                                                   |
- Results are shown from the server's reason codes, with clear messages: `CHECKED_IN`, `MEMBERSHIP_EXPIRED`, `MEMBERSHIP_FROZEN`, `ALREADY_CHECKED_IN`, `OUTSIDE_HOURS`, `WRONG_GYM`, `INVALID_PASS`.
  - Staff scanner screens show a large, unmistakable success/failure state with the member's name and photo for identity confirmation.
- Check-in time is the **server timestamp**, in the gym's timezone. Device time is never used.
- Attendance records are **never deleted**. Corrections (wrong member, duplicate) are a **void with reason** by an authorized role, and they're audited.
- An offline check-in is a _request_ only, never shown as attended (`offline-database.md` section 9).
- Attendance counts, streaks and stats shown to members or owners come from the server.

## 6. Membership Expiration

- **Validity is calculated by the backend**, using the gym's timezone, inclusive/exclusive end-date rules, grace periods, freeze extensions, scheduled renewals and plan policies.
- The app displays the server-provided `status`, `validFrom`, `validUntil`, `daysRemaining` and `isInGracePeriod`. It never decides access or eligibility from its own date math.
- Display-only formatting is allowed: formatting `validUntil` in the **gym's timezone** (never the device timezone), and countdown labels ("Expires today", "3 days left") derived from server fields.
- Offline: show the last known status with "as of <lastSyncedAt>". Never upgrade an expired membership to active from local calculation. If cached data says `active` but `validUntil` has passed, show "Status needs refresh", not "Active".
- Expiry reminders (7 / 3 / 1 days, expired) are sent by the backend (section 10). The app doesn't schedule local reminders for business expiry.
- Renewal CTAs appear based on server flags (`canRenew`, `renewalWindowOpen`), not app-side date rules.

## 7. Plan Management

- Plans are defined **per gym**, and created or edited **only by the gym owner** (or a super admin).
- A plan definition has a consistent shape, mirrored by Zod schemas that match the backend:
  `id, gymId, name, description, duration { unit: 'day'|'week'|'month'|'year', count }, price (rupees), benefits { accessHours?, classCredits?, locations? }, freezePolicy { allowed, maxDays }, status: 'active'|'archived', version`.
- Plans that have memberships are **archived, never deleted**. Price or term changes apply to **new purchases only** (via plan versioning on the server). Existing memberships keep their snapshot (section 3).
- The app **never hardcodes** plans, prices, durations or benefits. Always fetch the gym's active plans.
- Only `active` plans are purchasable. Archived plans are still shown on existing memberships and in history.
- Plan forms (owner) validate on the client for UX: required fields, positive price and duration, length limits. The server validates again and has the final say.

## 8. Member Lifecycle

- Member lifecycle state (server-owned):
  ```
  invited → registered → pending_approval → active ⇄ inactive → deactivated
                                              ↑__________ reactivated ______|
  ```
  | Transition | Trigger                                                    | Who             |
  | ---------- | ---------------------------------------------------------- | --------------- |
  | Invite     | Owner invites by email/phone, or shares gym join link/code | Owner           |
  | Register   | User creates account / accepts invite                      | User            |
  | Approve    | Gym approval (if required by gym settings)                 | Owner           |
  | Activate   | Server: approved + valid membership                        | Backend         |
  | Inactive   | Server: no valid membership                                | Backend         |
  | Deactivate | Owner action with reason, or member leaves gym             | Owner / Member  |
  | Reactivate | Owner action or new membership purchase                    | Owner / Backend |
- Registration:
  - Duplicate detection (email/phone) and gym-code validation happen on the server.
  - The app collects only the fields the gym requires (from gym settings), with explicit consent for terms and the privacy policy.
- **Deactivation is a soft state.** History (memberships, payments, attendance) is kept, access is revoked, and future bookings follow backend policy. It needs a reason and is audited.
- **Account deletion** must be available in-app (App Store / Play requirement). The backend anonymizes personal data but keeps financial and audit records required by law. The app explains this before the user confirms, and requires step-up authentication.
- A user leaving one gym doesn't affect their membership in other gyms.

## 9. Role Management

- Roles and their scope:
  | Role          | Scope                     | Core capabilities                                                                                |
  | ------------- | ------------------------- | ------------------------------------------------------------------------------------------------ |
  | `Super_Admin` | Platform (all gyms)       | Gym onboarding/suspension, ownership transfer override, platform support, cross-tenant audit     |
  | `Gym_Owner`   | Own gym                   | Plans, members, trainers, payments, attendance corrections, gym settings, reports, gym audit log |
  | `Gym_Staff`     | Assigned gym(s)           | Assigned classes, check-in members, view assigned members (limited fields), class attendance     |
  | `member`      | Own data in joined gym(s) | View/buy/renew own membership, bookings, own attendance, own payments, profile                   |
- Roles belong to the admin website. In this app, being a **member** is a link between an app account and a gym member record, not a role.
- Role assignment rules (the backend enforces them, the app reflects them):
  - Ownership changes only through the transfer in section 1, started by the current owner or a super admin and confirmed by the backend.
  - Only the **gym owner** assigns or removes trainers in their gym.
  - **Nobody can grant themselves** a role or escalate their own permissions.
  - Every role change needs a reason, is audited, and takes effect on the next permission refresh (`security-auth.md` section 4).
- **Super admin features aren't part of the member/owner/trainer app experience.** If they're ever exposed in mobile, they live in a separate `(platform)` route group with its own guard, step-up authentication and a visible "acting as platform admin" banner.
- UI uses permissions (`can('plans:manage')`), never role names (`security-auth.md` section 4).

## 10. Notification Rules

- Notifications come **only from valid, server-confirmed business events**, emitted by the backend:
  | Event                                         | Recipient               | Category                 |
  | --------------------------------------------- | ----------------------- | ------------------------ |
  | Membership activated / renewed                | Member                  | Transactional            |
  | Membership expiring (7/3/1 days) / expired    | Member (+ owner digest) | Transactional            |
  | Payment succeeded / failed / refunded         | Member (+ owner)        | Transactional            |
  | Booking confirmed / cancelled / class changed | Member, trainer         | Transactional            |
  | Check-in confirmed (optional)                 | Member                  | Transactional            |
  | Role granted / removed, ownership transfer    | Affected user           | Security                 |
  | New member joined / pending approval          | Owner                   | Operational              |
  | Gym announcements                             | Members of that gym     | Marketing/info (opt-out) |
- The app **never** sends or schedules notifications for unconfirmed events (queued offline actions, pending payments, local estimates).
- Local notifications are only for **user-created personal reminders** (e.g. a workout reminder), and they never state business facts ("Your membership is active").
- Payloads contain `eventId`, `tenantId`, `type` and a deep-link path. **No sensitive data** (amounts with personal details, health data, tokens), because notifications show on the lock screen.
- The client de-duplicates by `eventId`. Validate the payload with Zod and the tenant before routing (`security-auth.md` section 5).
- Respect user preferences per category. Transactional and security notifications can't be fully disabled; marketing ones can. Gym announcements respect quiet hours set on the server.
- Tapping a notification opens the relevant screen via deep link and refetches its data. Never trust the payload as current state.

## 11. Audit Logging

- The **backend** keeps an immutable audit trail for sensitive operations:
  - Ownership transfer, role grant or removal.
  - Plan create, edit or archive.
  - Membership assign, renew, freeze, cancel or adjust.
  - Payment record, refund, void or adjustment.
  - Attendance manual check-in or void.
  - Member approval, deactivation or reactivation, and account deletion.
  - Gym settings changes.
  - Super admin cross-tenant access.
- Each audit event records: **who** (actor user ID + role + tenant), **what** (action, entity, before/after), **when** (server time), **where** (app version, platform, device ID, IP from the server), and **why** (reason).
- Client responsibilities:
  - Collect a **mandatory reason** in the UI wherever the backend requires one (voids, refunds, adjustments, deactivations, role changes, manual check-ins). Use a reason picker + optional note, validated with Zod.
  - Send device context headers (`X-App-Version`, `X-Platform`, device/session ID).
  - Require step-up authentication for the highest-risk actions (`security-auth.md` section 11).
  - **Never** send a fake or overridden actor. Identity comes from the token only.
- The app never writes audit records itself. **Analytics isn't an audit trail.**
- Audit logs are read-only in the app: owners see their gym's log, super admins see platform logs. Nothing can be edited or deleted.

## 12. Business Logic Ownership

- **Authoritative business logic lives in the backend.** The app holds no logic whose result changes money, access, entitlement, attendance or permissions.
  | Concern                                      | Backend (authoritative) | App (allowed)                         |
  | -------------------------------------------- | ----------------------- | ------------------------------------- |
  | Prices, taxes, discounts, proration          | Calculates              | Displays server amounts               |
  | Membership validity, grace, freeze extension | Calculates              | Displays status/dates in gym timezone |
  | Check-in eligibility                         | Decides                 | Shows result + reason                 |
  | Booking capacity, credits, waitlist          | Decides                 | Shows availability from server        |
  | Permissions & roles                          | Decides                 | Shows/hides UI (`can()`)              |
  | Notifications                                | Emits from events       | Displays, routes, preferences UI      |
  | Reports & stats                              | Aggregates              | Renders charts                        |
  | Form validation                              | Final validation        | UX validation mirroring server rules  |
- Business thresholds and policies (check-in cooldown, freeze limits, renewal window, approval required, opening hours) come from **server config / gym settings**. Never hardcode them in the app.
- Domain enums and constants are aligned with backend schemas (`api-data.md` section 5). New server values must not crash older apps (tolerant readers).
- If a feature needs a business rule the backend doesn't provide yet, **flag it and request a backend change**. Don't implement it in the app "temporarily".
- Domain error codes from the backend (e.g. `OWNER_TRANSFER_REQUIRED`, `MEMBERSHIP_FROZEN`, `PLAN_ARCHIVED`, `FREEZE_LIMIT_REACHED`) are mapped to user-friendly messages in one place (`core/errors/errorMessages.ts`) and shown with a next action.
