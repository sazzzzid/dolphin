---
description: Offline-first & local database — SQLite standards, outbox sync, conflict resolution, cache persistence, migrations, data integrity, server authority, offline transaction safety
globs: src/core/db/**, src/core/sync/**, src/features/**/db/**, src/features/**/api/**
alwaysApply: false
---

# Offline & Database

Stack: expo-sqlite (async API) · TanStack Query · Zustand · Zod · expo-secure-store · expo-network · expo-crypto (UUIDs).
Domain: member profile, membership, digital check-in card, class schedule & bookings, attendance.

## Folder layout (extends `architecture.mdc`)

```
src/core/db/
├── client.ts              # open DB, PRAGMAs, SQLiteProvider config
├── migrations/
│   ├── index.ts           # ordered migration list
│   ├── 0001_init.ts
│   └── 0002_add_bookings.ts
├── transaction.ts         # withExclusiveTransactionAsync helpers
└── reset.ts               # wipe on logout / account switch
src/core/sync/
├── outbox.ts              # enqueue / claim / complete / fail
├── engine.ts              # push → pull loop, triggers, locking
├── policies.ts            # per-entity conflict & offline policies
└── useSyncStatus.ts       # UI-facing sync state
src/features/<x>/db/
└── <x>.repository.ts      # typed SQL for that feature's tables (Zod-validated rows)
```

## 1. Offline-First Strategy

- **Essential member information must be readable offline:**
  | Data                                               | Offline        | Notes                                    |
  | -------------------------------------------------- | -------------- | ---------------------------------------- |
  | Member profile (name, photo, member ID)            | ✅ Read        |                                          |
  | Membership summary (plan, status, expiry, credits) | ✅ Read        | Always show "as of <lastSyncedAt>"       |
  | Digital check-in card / QR                         | ✅ Read        | Server-signed token; refresh when online |
  | Upcoming bookings (next 14 days)                   | ✅ Read        |                                          |
  | Class schedule (next 7 days)                       | ✅ Read        |                                          |
  | Recent attendance (last 90 days)                   | ✅ Read        |                                          |
  | Full history, other members, search                | ❌ Online only |                                          |
- **Every write is classified** in `core/sync/policies.ts`:
  | Class                                              | Examples                                                                                  | Offline behaviour                                                                        |
  | -------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
  | **Queueable** (personal, low-conflict, idempotent) | Profile preferences, personal notes, workout log entries, self check-in _request_         | Saved locally, added to the outbox, and shown as **Pending sync**                        |
  | **Online-only** (financial, capacity, entitlement) | Payments, membership purchase / renewal / freeze, class booking & cancellation, transfers | **Blocked offline**, with a clear message: "You're offline. Connect to book this class." |
- Read path for offline-capable entities: **SQLite is the local read model.** The UI reads through TanStack Query, whose `queryFn` reads the **repository**. The sync engine writes server data into SQLite, then invalidates the matching query keys.
- Online-only entities use the normal flow (Query → API, per `api-data.mdc`).
- The app must launch, authenticate from stored session, and render essential screens with **no network**. Don't block startup on network calls.
- A global sync indicator (`useSyncStatus`) shows one of: offline, syncing, _N_ pending, or "needs attention" (failed or conflicted items).
- Track connectivity with `expo-network` → TanStack Query `onlineManager` + sync engine triggers. Never infer connectivity from a single failed request.

## 2. SQLite Standards

- One database, opened once in `core/db/client.ts` (`SQLiteProvider` at the root, `useSQLiteContext()` / exported `db` for non-React code). Never call `openDatabaseAsync` in features.
- Run these PRAGMAs on open:
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  ```
- Use the async API only (`runAsync`, `getFirstAsync`, `getAllAsync`, `execAsync`). Never use the synchronous variants on the JS thread.
- **Always use parameterized queries.** Never interpolate values into SQL strings:
  ```ts
  // ❌ db.getFirstAsync(`SELECT * FROM members WHERE id = '${id}'`)
  // ✅ db.getFirstAsync<MemberRow>('SELECT * FROM members WHERE id = ?', [id])
  ```
- All SQL lives in repositories (`features/<x>/db/<x>.repository.ts`). Components, hooks and API files never contain SQL.
- Repositories validate rows with Zod and map them to domain models (`snake_case` columns become camelCase models), the same way the API layer does.
- Table conventions:
  - `id TEXT PRIMARY KEY` holding the server ID or a client UUID (`expo-crypto` `randomUUID()`).
  - Every synced table has `version INTEGER NOT NULL` (or `server_updated_at TEXT`), `synced_at TEXT`, and `deleted INTEGER NOT NULL DEFAULT 0` for tombstones.
  - Dates are ISO-8601 UTC `TEXT`. Booleans are `INTEGER` 0/1. Money is integer minor units.
  - Add indexes for every `WHERE` / `ORDER BY` / foreign key used by screens.
- Reuse prepared statements (`prepareAsync`) for hot loops and bulk inserts, and always `finalizeAsync` them in `finally`.
- Bulk writes (sync pulls) go in **one transaction** per batch. Never use one transaction per row.
- **Encryption:** member PII and attendance live in an encrypted database, using the expo-sqlite SQLCipher option (`useSQLCipher` in the config plugin + `PRAGMA key`). The key is generated with `expo-crypto`, stored in SecureStore, and never logged.
- Small key-value preferences use `expo-sqlite/kv-store`, never ad-hoc tables. Tokens use SecureStore, never SQLite.

## 3. Data Synchronization

- **Outbox pattern.** Every queueable write is a local change **and** an outbox entry, committed in **one transaction**:
  ```sql
  CREATE TABLE outbox (
    id              TEXT PRIMARY KEY,          -- client UUID, also sent as Idempotency-Key
    entity          TEXT NOT NULL,             -- 'profile' | 'note' | 'check_in_request' ...
    entity_id       TEXT NOT NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('create','update','delete')),
    payload         TEXT NOT NULL,             -- JSON, validated by Zod before insert
    base_version    INTEGER,                   -- server version the change was based on
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','in_flight','failed','conflict','dead')),
    attempts        INTEGER NOT NULL DEFAULT 0,
    last_error_code TEXT,
    next_attempt_at TEXT,
    created_at      TEXT NOT NULL
  );
  CREATE INDEX idx_outbox_status ON outbox(status, next_attempt_at);
  ```
- **Sync engine (`core/sync/engine.ts`)** rules:
  1. **Single-flight:** only one sync run at a time, enforced with an in-memory lock.
  2. **Triggers:** after enqueue, on reconnect, on app foreground, after login, and periodically via `expo-background-task` (OS-scheduled). Never run a JS interval loop.
  3. **Push before pull:** send pending outbox entries first, then pull server changes.
  4. **Ordering:** FIFO per `entity_id`. Independent entities can be sent in parallel (small concurrency limit).
  5. **Claim → send → complete:** mark the entry `in_flight`, then send with an `Idempotency-Key: <outbox.id>` header. On a 2xx, apply the server response to the local row **and** delete the outbox entry in **one transaction**.
  6. **Crash safety:** at startup, reset `in_flight` entries older than the request timeout to `pending`. The idempotency key makes resending safe.
  7. **Backoff:** retryable failures (`NETWORK`, `TIMEOUT`, `SERVER`, `RATE_LIMITED`) use exponential backoff with jitter via `next_attempt_at`. After `MAX_SYNC_ATTEMPTS`, the entry becomes `dead` and is shown to the user.
  8. **Non-retryable:** `VALIDATION` or `FORBIDDEN` responses mark the entry `failed` and roll back the local change to the server state. `CONFLICT` follows section 4.
- **Pull (delta sync):** request changes since the stored server cursor (`GET /sync?since=<cursor>`, or per-resource `updated_since`). Upsert the rows, apply tombstones, then save the new cursor, all **in the same transaction**. Never save the cursor before the rows are written.
- Sync runs only for an authenticated session. If the session expires mid-sync, stop and keep the outbox untouched.
- **Logout:** if pending entries exist, warn the user ("3 changes haven't synced"). Offer to sync now, or discard and sign out. Then wipe the database (section 5).
- After each sync run, invalidate the affected TanStack Query keys. Never push results into Zustand.

## 4. Conflict Resolution

- Conflicts are detected **by the server** using `base_version` (or an `If-Match` ETag). The server replies `409` with the current server entity. The client **never** resolves conflicts by comparing device timestamps.
- Each entity's policy is defined in `core/sync/policies.ts`:
  | Entity                                                      | Policy                             | Client behaviour on conflict                                                                                                                |
  | ----------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
  | Membership, plan, credits, payments                         | **Server wins**, client read-only  | Never edited locally, so no conflict possible                                                                                               |
  | Attendance records                                          | **Server wins**, client read-only  | Local check-in requests live in the outbox, not the attendance table                                                                        |
  | Class bookings                                              | **Server wins**, online-only       | Not queued, so no offline conflict                                                                                                          |
  | Profile fields                                              | **Server wins, field-level merge** | Re-apply local changes to fields the server didn't change. If the same field changed on both sides, keep the server value and tell the user |
  | Personal notes / workout logs (client-created, append-only) | **Client creates, server accepts** | Client UUID makes creates idempotent; edits use `base_version`                                                                              |
  | Any entity deleted on server                                | **Delete wins**                    | Drop the local pending edit and inform the user                                                                                             |
- A conflicting outbox entry becomes `conflict`. Apply the policy automatically. When user intent would be lost, show it in a "Needs attention" list with the server value and the user's change, and offer **Keep server version** or **Re-apply my change** (re-apply means a new outbox entry with the fresh `base_version`).
- Never silently discard user input. Never silently overwrite server data.
- Device clocks are untrusted. `client_created_at` is for display only. The official time of any record (check-ins, bookings) is the **server timestamp**.

## 5. Cache Persistence

- Persist **only** the data listed in section 1. Everything else stays in memory (TanStack Query) and is refetched.
- Never persist:
  - Tokens or secrets (they go in SecureStore).
  - Payment details or card data.
  - Other members' personal data.
  - Search results or unbounded lists.
  - Raw API responses "just in case".
- **One persistence layer per entity:** offline entities persist in SQLite. Don't also persist them through a TanStack Query persister.
- Retention and eviction run after each successful pull:
  | Data           | Keep                             |
  | -------------- | -------------------------------- |
  | Attendance     | Last 90 days                     |
  | Class schedule | Today − 1 day → today + 7 days   |
  | Bookings       | Upcoming + last 30 days          |
  | Tombstones     | Purge after cursor confirms them |
- Each persisted entity records `synced_at`. The UI shows staleness for entitlement data ("Membership status as of 10:42 today") and refreshes automatically when online.
- **Logout or account switch** runs `core/db/reset.ts`: delete all user data (or the encrypted DB file and its key), run `queryClient.clear()`, reset user-scoped Zustand stores, and clear the sync cursor. No data from a previous member may remain.
- Keep the database small. Watch its size, and if it goes over the budget (e.g. 50 MB), evict the oldest cache data first. Never evict the outbox.

## 6. Database Migration

- Use versioned, **forward-only** migrations tracked with `PRAGMA user_version`:
  ```ts
  // core/db/migrations/index.ts
  export const MIGRATIONS: Migration[] = [
    m0001Init,
    m0002AddBookings,
    m0003AttendanceIndex,
  ];

  export async function migrate(db: SQLiteDatabase) {
    const { user_version: current } = (await db.getFirstAsync<{
      user_version: number;
    }>("PRAGMA user_version"))!;
    for (const [index, migration] of MIGRATIONS.entries()) {
      const version = index + 1;
      if (version <= current) continue;
      await db.withExclusiveTransactionAsync(async (tx) => {
        await migration.up(tx);
        await tx.execAsync(`PRAGMA user_version = ${version}`);
      });
    }
  }
  ```
- Migrations run during bootstrap (`SQLiteProvider` `onInit`), **before** any repository access and before the splash screen hides.
- Each migration is its own file (`NNNN_description.ts`) and runs in an exclusive transaction. If one fails, it rolls back completely.
- **Never edit or reorder a migration that has shipped.** Fixes go in a new migration.
- Destructive changes (rename or drop a column, change a type) follow **create new table → copy data → drop old → rename**, inside the migration transaction.
- **The outbox is sacred:** migrations must preserve unsynced outbox entries. Cache tables may be dropped and rebuilt (followed by a full resync), but the outbox may not.
- Failure handling: log the failure with the migration version (no data). For cache-only tables, fall back to drop-and-resync. Never get stuck in a crash loop.
- Each migration needs a test: start from **every shipped schema version**, run the migration, and check the schema and data are correct.
- Don't link SQLite schema changes to API versions. Local schema and the API contract evolve independently, connected by repositories and schemas.

## 7. Data Integrity

- Enforce the schema: `NOT NULL`, `CHECK`, `UNIQUE` and `FOREIGN KEY ... ON DELETE CASCADE` where it fits. The database must reject invalid states, not just the app.
- **Any write that touches more than one statement goes in a transaction** (`withExclusiveTransactionAsync`): local change + outbox entry, pull batch + cursor, server response + outbox removal.
- **Versioned upserts** stop stale server data from overwriting newer data:
  ```sql
  INSERT INTO members (id, name, status, version, synced_at) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name, status = excluded.status, version = excluded.version, synced_at = excluded.synced_at
  WHERE excluded.version > members.version;
  ```
- **Membership and attendance are read-only** on the client. Only the sync engine writes them, and only from server responses. Features never `INSERT`/`UPDATE` these tables.
- Pending check-ins live **only** in the outbox, never mixed into the confirmed `attendance` table.
- Validate with Zod both on the way in (payloads written to the outbox, server rows written to tables) and on the way out (rows read from SQLite). Rows that fail validation are logged and skipped, and trigger a refetch. They never crash the screen.
- Client-generated IDs are UUID v4 (`expo-crypto`). Never use timestamps or incrementing counters as IDs.
- **Corruption recovery:** if opening the database or queries fail with corruption errors, export outbox entries if readable, then delete the database file, recreate it, run migrations, re-queue the exported entries, and do a full resync. Log the event.
- Never log row contents containing PII or attendance data.

## 8. Server Authority

- **The backend is the source of truth** for membership status, expiry, plan, credits, bookings, capacity, attendance and payments. Local data is a **cache of the last confirmed server state** plus pending intents in the outbox.
- After every successful mutation or sync, the server's response **overwrites** local values (version, timestamps, computed fields). The client never keeps its own version over the server's.
- The client **never computes entitlements** that are authoritative: whether a membership is active, remaining credits, check-in eligibility, attendance counts or streaks. It displays server-provided values. Local estimates (e.g. "1 check-in pending") are clearly labeled as pending.
- Check-in passes and QR tokens are **server-issued and signed**. The client displays them and refreshes them before expiry when online, but never generates or extends them locally.
- If server data changes underneath local data (a membership is frozen or a booking cancelled by staff), the next pull applies it and the UI updates, even if that removes something the user sees.
- On login, after account switch, or when the sync cursor is invalid, do a **full resync** from the server. Never merge two members' local data.

## 9. Offline Transaction Safety

- **Never present an unconfirmed server operation as completed.** "Done" requires a **2xx from the server**.
- UI status vocabulary (shared `SyncBadge` component):
  | State                   | Label                          | Meaning                        |
  | ----------------------- | ------------------------------ | ------------------------------ |
  | `pending` / `in_flight` | "Pending sync" / "Syncing…"    | Saved on device, not confirmed |
  | confirmed               | (no badge) / "Confirmed"       | Server accepted                |
  | `failed` / `dead`       | "Couldn't sync — tap to retry" | Needs user action              |
  | `conflict`              | "Needs your review"            | Section 4                      |
- **Online-only operations** (payments, purchases, renewals, freezes, bookings, cancellations):
  - Disabled offline with an explanation. Never queued.
  - No optimistic success. Show a loading state until the server responds, then a confirmation **with server data** (booking reference, receipt).
  - On timeout or uncertain outcome, **don't assume failure or success**. Show "We couldn't confirm. Checking…" and verify with a status refetch before allowing a retry. Use idempotency keys so a retry can't double-charge or double-book.
- **Queueable operations:** an optimistic local update is allowed **only with a visible pending badge**, and the change is reverted if the server rejects it.
- **Self check-in offline:** record a check-in _request_ (outbox) and show "Check-in pending, will confirm when online". Never show it as attended, never add it to attendance totals, and never present it as valid entry.
- Notifications and receipts are sent only for server-confirmed operations, never for queued intents.
- Every pending item stays visible and recoverable (retry or discard) until it's confirmed or the user explicitly removes it. Nothing fails silently.
