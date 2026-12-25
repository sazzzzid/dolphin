---
paths:
  - "src/core/**"
  - "src/features/**/fetchers/**"
  - "src/features/**/store/**"
  - "src/features/**/schemas/**"
  - "src/features/**/hooks/**"
---

# API & Data Management

Stack: fetch · TanStack Query 5 · Zustand 5 · Zod 4 · expo-secure-store · expo-sqlite.

## Data flow

```
Screen ──► use<Resource>() (hooks/) ──► fetch<Resource>() (fetchers/) ──► apiClient (core/api) ──► Backend
  ▲              │ TanStack Query cache            │ Zod parse + DTO→model        │ auth, headers, error mapping
  └── UI state ◄─┘                                 └─ throws AppError ◄───────────┘
```

## Folder layout

```
src/core/api/
├── http.ts            # sendRequest: one fetch call with headers, timeout and parsing
├── serverClock.ts     # the server's time, for token expiry
├── client.ts          # apiClient: attaches the token, refreshes on 401, unwraps `data`, maps errors
├── pagination.ts      # paginated response schema helpers
└── index.ts
src/core/errors/       # AppError, toAppError, error codes
src/core/query/        # queryClient, defaults, focus/online managers, staleTime constants
src/features/<x>/fetchers/
├── <x>.fetchers.ts    # URLs + one function per request (no React)
└── <x>.keys.ts        # query keys
src/features/<x>/hooks/
├── use<Resource>.ts       # useQuery / useInfiniteQuery around a fetcher
└── use<Verb><Resource>.ts # useMutation around a fetcher
src/features/<x>/schemas/<x>.schema.ts   # DTO schemas, domain types
```

## 1. API Client Standards

- Features call the backend only through **`apiClient`** from `@/core/api`. Never call `fetch` yourself, and don't add Axios or another HTTP package.
  ```ts
  apiClient.get("/workouts", { schema: workoutListSchema, params: { page: 1 }, signal });
  apiClient.post("/auth/login", body, { schema: tokenPairSchema, isPublic: true });
  ```
- Methods: `get`, `post`, `put`, `patch`, `delete`. Pass a Zod `schema` to get checked, typed data. Without one it returns nothing.
- Endpoints that need no login pass `{ isPublic: true }`. They get no token, and a 401 from them never starts a refresh.
- `apiClient` already does these, so never repeat them in a feature: adds the token, refreshes it once when it expires, unwraps `data`, times out after 15 seconds, and rejects with `AppError`.
- What happens when a refresh fails depends on the cause (`security-auth.md` section 3): **network, timeout, 429 and 5xx keep the session**. Only a rejected token signs the user out.
- Paths start with `/` and go only to our backend. To load anything from another host, ask first.
- Uploads: pass a `FormData` body and never set `Content-Type`. `fetch` has no upload progress, so show a plain "uploading" state.
- Never log request or response bodies, headers or tokens.

## 2. TanStack Query Standards

- **All server state** lives in TanStack Query: reads with `useQuery` / `useInfiniteQuery`, writes with `useMutation`. Never use `useEffect` + `useState` for fetching. Never copy query data into Zustand or local state, except to seed form `defaultValues`.
- One `QueryClient` in `core/query/client.ts`:
  ```ts
  export const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME.DEFAULT,
        gcTime: GC_TIME.DEFAULT,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
    queryCache: new QueryCache({ onError: reportQueryError }),
    mutationCache: new MutationCache({ onError: reportMutationError }),
  });
  ```
- RN wiring (once): `focusManager` driven by `AppState` (see `react-native-expo.md` section 8), and `onlineManager` driven by network state (`expo-network` listener) so queries pause offline and resume on reconnect.
- Keys live in `fetchers/<x>.keys.ts`. When a query is also prefetched, define it with **`queryOptions`** in its hook file, so one definition serves `useQuery`, `prefetchQuery`, `ensureQueryData` and `setQueryData` with full typing:
  ```ts
  export const workoutKeys = {
    all: ["workouts"] as const,
    lists: () => [...workoutKeys.all, "list"] as const,
    list: (filters: WorkoutFilters) =>
      [...workoutKeys.lists(), filters] as const,
    details: () => [...workoutKeys.all, "detail"] as const,
    detail: (id: string) => [...workoutKeys.details(), id] as const,
  };

  export const workoutDetailQuery = (id: string) =>
    queryOptions({
      queryKey: workoutKeys.detail(id),
      queryFn: ({ signal }) => fetchWorkout(id, signal),
    });
  ```
- Personal data (workouts, food, weight) uses keys like the ones above. **Gym-scoped data must start with the tenant**, or one gym's data can show in another:
  ```ts
  all: (tenantId: string) => ["tenant", tenantId, "members"] as const,
  ```
- Hooks are thin and return the query result as it is, so components can use `data`, `isPending`, `isError` and `refetch`. Set `enabled`, `select` and `staleTime` in the hook, not in components.
- TanStack Query is version 5: always pass **one options object**. `useQuery(key, fetcher, options)` no longer exists.
- Query keys include **every variable** the `queryFn` uses (ids, filters, page size, search term). Keys are arrays, ordered general to specific, and serializable.
- Use `enabled` for dependent queries (`enabled: !!userId`). Never call hooks conditionally.
- Use `select` for derived or sliced data, so components re-render only on the slice they use.
- Mutations: put invalidation or cache updates in the hook (`onSuccess` / `onSettled`), not in components. Components handle UI only (navigate, toast) through `mutate(vars, { onSuccess })`.
- Use the standard `useQuery` state handling (`isPending` / `isError` / `data`), per `ui-design-system.md` sections 10–12. Don't mix in Suspense queries unless the project adopts Suspense across the board.

## 3. Zustand Standards

What belongs in Zustand, and how to avoid prop drilling: `state-management.md`. This section covers store setup.

- Zustand is **only** for client-side global state: session flags (`isSignedIn`, `hasOnboarded`), preferences (theme, units kg/lb, language), in-progress workout session UI state, and cross-screen UI state.
- Never put in Zustand: server data (use Query), form state (use RHF), tokens or secrets (use SecureStore), or large datasets (use SQLite).
- One small store per domain, typed with the curried `create<T>()` form, with actions inside the store:
  ```ts
  type PreferencesState = {
    theme: ThemePreference;
    weightUnit: "kg" | "lb";
    setTheme: (theme: ThemePreference) => void;
    setWeightUnit: (unit: "kg" | "lb") => void;
    reset: () => void;
  };

  const initialState = { theme: "system", weightUnit: "kg" } as const;

  export const usePreferencesStore = create<PreferencesState>()(
    persist(
      (set) => ({
        ...initialState,
        setTheme: (theme) => set({ theme }),
        setWeightUnit: (weightUnit) => set({ weightUnit }),
        reset: () => set(initialState),
      }),
      {
        name: STORAGE_KEYS.PREFERENCES,
        storage: createJSONStorage(() => kvStorage), // expo-sqlite/kv-store wrapper in core/storage
        partialize: ({ theme, weightUnit }) => ({ theme, weightUnit }),
        version: 1,
        migrate: migratePreferences,
      },
    ),
  );
  ```
- Components always read with selectors (`usePreferencesStore((s) => s.theme)`), or `useShallow` for several fields. Never subscribe to the whole store.
- Persist only what must survive restarts (`partialize`). Bump `version` and write a `migrate` function when the persisted shape changes.
- Every store exposes `reset()`, and logout resets every user-scoped store.
- Non-React code (interceptors, services) uses `useXStore.getState()` / `.setState()`. Never import a store into `shared/`.

## 4. API Service Layer

- The whole pattern:
  ```ts
  // fetchers/workouts.fetchers.ts
  const WORKOUT_URLS = {
    list: '/workouts',
    detail: (id: string) => `/workouts/${encodeURIComponent(id)}`,
  } as const;

  export const fetchWorkouts = (params: WorkoutFilters, signal?: AbortSignal) =>
    apiClient.get(WORKOUT_URLS.list, { schema: workoutListSchema, params, signal });

  // hooks/useWorkouts.ts
  export function useWorkouts(filters: WorkoutFilters) {
    return useQuery({
      queryKey: workoutKeys.list(filters),
      queryFn: ({ signal }) => fetchWorkouts(filters, signal),
    });
  }

  // components/WorkoutList.tsx
  const { data: workouts, isPending, isError, refetch } = useWorkouts(filters);
  ```
- Fetchers live **only** in `features/<x>/fetchers/<x>.fetchers.ts`, with that feature's URLs at the top. They take plain typed arguments, never `queryKey` or `any`, so they're easy to test and reuse. Names start with `fetch` for reads and the action for writes (`createWorkout`). They:
  1. Take typed params, and an optional `signal` for reads.
  2. Call `apiClient` with a Zod `schema`, which also maps the DTO to the domain model.
  3. Return typed domain data, or throw `AppError`.
  ```ts
  export async function createWorkout(
    input: CreateWorkoutInput,
  ): Promise<Workout> {
    const body = createWorkoutRequestSchema.parse(input);
    return apiClient.post(WORKOUT_URLS.list, body, { schema: workoutDtoSchema });
  }
  ```
- Fetchers contain no React, hooks, stores, navigation, toasts or UI copy.
- Components and screens **never** import a fetcher or `apiClient`. They use hooks only.
- URL path params are always encoded (`encodeURIComponent`). Query params go through `params`, never string concatenation.

## 5. API Contract

- The backend API documentation (OpenAPI/Swagger) is the source of truth. Zod schemas in `features/<x>/schemas/` mirror it **exactly**: field names, nullability, optionality, enums and formats.
- Keep the backend's DTO shape and the app's domain model separate. Map them in the schema with `.transform()` when they differ. Our backends already send **camelCase**. Keep instants as ISO strings and money as rupees; the formatters in `i18n-formatting.md` turn them into text.
  ```ts
  export const workoutDtoSchema = z
    .object({
      id: z.string(),
      title: z.string(),
      durationSec: z.number().int().nonnegative(),
      status: z.enum(["draft", "active", "done"]).catch("draft"),
      createdAt: z.iso.datetime(), // stays an ISO string
      notes: z.string().nullable(),
    })
    .transform(({ notes, ...dto }) => ({ ...dto, notes: notes ?? undefined }));

  export type Workout = z.output<typeof workoutDtoSchema>;
  ```
- Request bodies are validated with request schemas before sending. Request types come from those schemas.
- A contract change means updating the schema, the mapping and the tests in the **same PR**. If the backend publishes OpenAPI, prefer generating schemas and types (e.g. Orval / hey-api with Zod output) over writing them by hand, and never edit generated files.
- Backend error responses follow the documented error envelope, which is also parsed with Zod (section 10).

## 6. Request Cancellation

- Every `queryFn` passes TanStack Query's `signal` to `apiClient`. Obsolete requests are then cancelled automatically when the key changes (search, filters), the component unmounts, or `cancelQueries` runs.
- Search and type-ahead: debounce input (`useDebounce`, ~300ms), put the debounced term in the query key, and use `placeholderData: keepPreviousData` to avoid flashing empty states.
- Call `await queryClient.cancelQueries({ queryKey })` before optimistic updates, so in-flight fetches don't overwrite the optimistic data.
- Requests made outside Query (rare: uploads, one-off actions) use an `AbortController` that is aborted in effect cleanup or on user cancel.
- Never cancel a non-idempotent mutation (POST payment, create) mid-flight to "retry". Let it settle.
- Cancelled requests map to `AppError` code `CANCELLED` and are **never** shown to users or reported as errors.

## 7. Retry Strategy

- TanStack Query is the **only** retry layer. No hand-written retry loops.
- Queries:
  ```ts
  const MAX_QUERY_RETRIES = 2;
  const RETRYABLE: AppErrorCode[] = [
    "NETWORK",
    "TIMEOUT",
    "SERVER",
    "RATE_LIMITED",
  ];

  export const shouldRetryQuery = (failureCount: number, error: unknown) =>
    failureCount < MAX_QUERY_RETRIES &&
    error instanceof AppError &&
    RETRYABLE.includes(error.code);
  ```
  Use the default exponential backoff (`retryDelay`). For `429`, honor `Retry-After` when it's present.
- Never retry `4xx` (`VALIDATION`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`), `CONTRACT` or `CANCELLED`.
- Mutations: `retry: false` by default. Enable retries only for idempotent operations (PUT/DELETE, or POST with an `Idempotency-Key` header if the backend supports it).
- The token refresh runs **once** per 401 cycle, plus one immediate retry if its response was lost. Only a server rejection ends in sign-out. Never loop.
- Offline: queries and mutations pause through `onlineManager` and resume on reconnect. Don't burn retries while offline.

## 8. Cache Management

- Use the `staleTime` constants in `core/query/constants.ts`. No inline magic numbers.
  | Data type                       | staleTime | Example                         |
  | ------------------------------- | --------- | ------------------------------- |
  | Real-time / frequently changing | `0` – 30s | Today's log, active session     |
  | User-specific, moderate change  | 1–5 min   | Profile, workout history        |
  | Catalog / reference data        | 1 h       | Exercise library, food database |
  | Static config                   | 24 h      | App config, feature flags       |
- After a mutation, keep the cache correct:
  | Situation                                 | Action                                                                                                             |
  | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
  | Response returns the updated entity       | `setQueryData(detailKey, entity)` + invalidate affected lists                                                      |
  | Side effects on several resources         | `invalidateQueries` with the **narrowest** keys (`workoutKeys.lists()`), not everything                            |
  | Quick reversible action (like, check-off) | Optimistic update: `cancelQueries` → snapshot → `setQueryData` → rollback in `onError` → invalidate in `onSettled` |
- Invalidate hierarchically: `invalidateQueries({ queryKey: workoutKeys.all })` refreshes everything for workouts. Prefer specific keys.
- Never call `refetch()` from other screens to "sync" data. Invalidate keys instead.
- Prefetch predictable next screens (`queryClient.prefetchQuery(workoutDetailQuery(id))` on press-in or when a list item is visible) for instant navigation.
- **Logout** runs `queryClient.clear()` and resets user-scoped Zustand stores, so no user data survives across accounts.
- Persisting the cache offline (`persistQueryClient` with a SQLite-backed persister) is opt-in per query (`meta: { persist: true }`). Never persist sensitive data.

## 9. Pagination

- Prefer **cursor-based** pagination for feeds and history, and offset/page pagination only for numbered views.
- Use a shared schema helper in `core/api/pagination.ts`:
  ```ts
  export const cursorPageSchema = <T extends z.ZodTypeAny>(item: T) =>
    z.object({ items: z.array(item), nextCursor: z.string().nullable() });
  ```
- Infinite lists use `useInfiniteQuery`:
  ```ts
  export const useWorkoutHistory = (filters: HistoryFilters) =>
    useInfiniteQuery({
      queryKey: workoutKeys.list(filters),
      queryFn: ({ pageParam, signal }) =>
        fetchWorkoutHistory({ ...filters, cursor: pageParam, limit: PAGE_SIZE }, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
      maxPages: MAX_CACHED_PAGES,
      select: (data) => data.pages.flatMap((p) => p.items),
    });
  ```
- FlashList triggers the next page with `onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}`, shows 2 or 3 skeleton rows in the footer while fetching (`skeleton-loading.md`), and does pull-to-refresh with `refetch`.
- `PAGE_SIZE` is a constant (default 20). Never request unbounded lists. Never fetch all pages up front.
- Use `maxPages` to cap memory on long feeds.
- Numbered or offset views use `useQuery` with `page` in the key + `placeholderData: keepPreviousData`.
- Deduplicate items by `id` when merging pages, in case the backend's data shifts between requests.

## 10. API Error Handling

- Every error that reaches features is an `AppError` from `core/errors`:
  ```ts
  export type AppErrorCode =
    | "NETWORK"
    | "TIMEOUT"
    | "CANCELLED"
    | "VALIDATION"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "CONFLICT"
    | "RATE_LIMITED"
    | "UPGRADE_REQUIRED"
    | "SERVER"
    | "CONTRACT"
    | "UNKNOWN";

  export class AppError extends Error {
    constructor(
      readonly code: AppErrorCode,
      message: string, // technical, for logs only
      readonly options: {
        status?: number;
        serverCode?: string; // error.code from the backend, e.g. "EMAIL_NOT_VERIFIED"
        fieldErrors?: Record<string, string>;
        requestId?: string;
        cause?: unknown;
      } = {},
    ) {
      super(message, { cause: options.cause });
      this.name = "AppError";
    }
  }
  ```
- `core/errors` is the **only** place errors are normalized (`toAppError`, `appErrorFromResponse`):
  | Source                          | Code                                                                     |
  | ------------------------------- | ------------------------------------------------------------------------ |
  | The caller's `signal` aborted   | `CANCELLED`                                                              |
  | No response, network failure    | `NETWORK`                                                                |
  | No reply within the time limit  | `TIMEOUT`                                                                |
  | 400 / 422                       | `VALIDATION` (+ `fieldErrors` from envelope)                             |
  | 401 / 403 / 404 / 409 / 429     | `UNAUTHORIZED` / `FORBIDDEN` / `NOT_FOUND` / `CONFLICT` / `RATE_LIMITED` |
  | 426                             | `UPGRADE_REQUIRED` (show force-update screen)                            |
  | 5xx                             | `SERVER`                                                                 |
  | `ZodError`                      | `CONTRACT` (backend/app schema mismatch)                                 |
  | Anything else                   | `UNKNOWN`                                                                |
- Parse the backend error envelope with Zod: `{ success: false, error: { code, message, fields?, requestId? } }`. Copy `code` to `serverCode`, `fields` to `fieldErrors`, and `requestId`. Success bodies are `{ success: true, message, data }`; unwrap `data` in one place in `core/api`.
- Branch on `serverCode` when the HTTP status isn't specific enough: `EMAIL_NOT_VERIFIED`, `ACCOUNT_SUSPENDED` and `ACCOUNT_DELETED` are all `403`. Auth routes send `VALIDATION_ERROR`, other routes `VALIDATION`; both are `422`.
- Forms map `fieldErrors` onto fields with React Hook Form's `setError(field, { message })`.
- User-facing messages come **only** from the code-to-message map (`ui-design-system.md` section 12). Never show `error.message` from the backend.
- Report errors once, centrally (`QueryCache` / `MutationCache` `onError` → `core/logger` / monitoring) with code, status, endpoint and `requestId`. Never include tokens, request bodies or personal health data. Skip reporting for `CANCELLED`, and for `UNAUTHORIZED` (handled by the refresh flow).

## 11. Runtime Validation

- Validate **all external data** at the boundary before it enters the app:
  | Source                                     | Where                                                  |
  | ------------------------------------------ | ------------------------------------------------------ |
  | API responses                              | `fetchers/` → the `schema` passed to `apiClient`       |
  | API error envelopes                        | `toAppError`                                           |
  | SQLite rows                                | Repository functions in `core/db` / feature data layer |
  | Persisted Zustand state                    | `migrate` / `merge` with schema                        |
  | Push notification `data`, deep-link params | Handler / route file with `safeParse`                  |
  | Env vars                                   | `core/config/env.ts` at startup (fail fast)            |
  | User input                                 | React Hook Form + `zodResolver`                        |
- Use `parse` (it throws, becoming `CONTRACT`) for API responses, because bad data there is a bug. Use `safeParse` for user input, deep links, notifications and persisted data, where you can recover.
- Schemas are **tolerant readers**:
  - Unknown fields are stripped (the Zod object default). Never use `.strict()` on responses.
  - New enum values the app doesn't know yet fall back with `.catch(<safe default>)` or map to `'unknown'`.
  - Optional or nullable fields match the contract exactly. Don't make everything optional "to be safe".
- Infer types from schemas (`z.input` for DTOs and requests, `z.output` for domain models). Never write API types by hand alongside schemas.
- When a `CONTRACT` error happens, log the schema issue paths (`error.issues[].path`) without values, so mismatches can be diagnosed without leaking data.

## 12. API Versioning

- The API version is part of the base URL (`/v1`), set once as `API_VERSION` in `core/config`. Features never hardcode versions.
- Mobile binaries stay in use for months. **Every app version in the wild must keep working** until the backend formally sunsets it:
  - The client sends `X-App-Version` and `X-Platform` on every request.
  - The backend can return `426 Upgrade Required`, which becomes `UPGRADE_REQUIRED` and shows a blocking force-update screen with a store link.
  - Show a soft-update prompt when config reports a newer minimum recommended version.
- Rules for staying backward compatible on the client:
  - The tolerant-reader schemas in section 11 mean added fields or enum values never crash older builds.
  - Never rely on undocumented fields or the order of response properties.
  - Ship new features that need backend changes behind feature flags or a server-driven capability check, so they can roll out once the API is live.
- When moving to a new API version (`/v2`): add a new schema and request function next to the old one, switch per feature, and remove the old one only after the backend's sunset date. Log `Deprecation` / `Sunset` response headers in dev.
- OTA updates (`expo-updates`) can ship JS-side contract fixes, but only within the same `runtimeVersion`. Native-dependent changes still need a store release (see `react-native-expo.md` section 6).
- Any breaking API change needs a coordinated backend plan (versioned endpoint or a compatibility window). The app never assumes all users are on the latest build.
