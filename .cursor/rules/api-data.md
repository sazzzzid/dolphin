---
description: API & data management — Axios client, TanStack Query, Zustand, service layer, contracts, cancellation, retries, caching, pagination, error normalization, runtime validation, versioning
globs: src/**/*.ts, src/**/*.tsx
alwaysApply: false
---

# API & Data Management

Stack: Axios 1.x · TanStack Query 5 · Zustand 5 · Zod 4 · expo-secure-store · expo-sqlite.

## Data flow

```
Screen ──► use<Resource>() (x.queries.ts) ──► get<Resource>() (x.api.ts) ──► apiClient (core/api) ──► Backend
  ▲              │ TanStack Query cache            │ Zod parse + DTO→model        │ auth, headers, error mapping
  └── UI state ◄─┘                                 └─ throws AppError ◄───────────┘
```

## Folder layout

```
src/core/api/
├── client.ts          # axios instance
├── interceptors.ts    # auth header, 401 refresh, error mapping
├── refresh.ts         # single-flight token refresh
├── pagination.ts      # paginated response schema helpers
└── index.ts
src/core/errors/       # AppError, toAppError, error codes
src/core/query/        # queryClient, defaults, focus/online managers, staleTime constants
src/features/<x>/api/
├── <x>.api.ts         # request functions (I/O + Zod)
├── <x>.keys.ts        # query key factory + queryOptions
└── <x>.queries.ts     # useQuery / useInfiniteQuery / useMutation hooks
src/features/<x>/schemas/<x>.schema.ts   # DTO schemas, domain types
```

## 1. Axios Standards

- **One** Axios instance: `apiClient` from `@/core/api`. Never `axios.get(...)` directly, never `axios.create()` in features, never `fetch` for backend calls.
  ```ts
  // core/api/client.ts
  export const apiClient = axios.create({
    baseURL: `${env.EXPO_PUBLIC_API_URL}/${API_VERSION}`,
    timeout: REQUEST_TIMEOUT_MS, // 15_000
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-App-Version": Constants.expoConfig?.version ?? "unknown",
      "X-Platform": Platform.OS,
    },
  });
  ```
- Interceptors (registered once in `interceptors.ts`):
  - **Request:** attach `Authorization: Bearer <accessToken>` from the in-memory session (loaded from SecureStore at bootstrap, not read from SecureStore on every request). Add `Accept-Language`.
  - **Response error:** on `401`, do a single-flight refresh. If several requests fail together, they all wait for **one** refresh promise, then each original request is retried once. If the refresh fails, call `logout()`, which clears tokens and runs `queryClient.clear()`, then redirect to login.
  - **Response error:** always reject with `toAppError(error)` (section 10). Features never see `AxiosError`.
- Never log request or response bodies, `Authorization` headers or tokens. In dev, log method, URL, status and duration only, through `core/logger`.
- Uploads use `multipart/form-data` with `onUploadProgress` and an `AbortSignal`.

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
- RN wiring (once): `focusManager` driven by `AppState` (see `react-native-expo.mdc` section 8), and `onlineManager` driven by network state (`expo-network` listener) so queries pause offline and resume on reconnect.
- Define queries with **`queryOptions`** in `<x>.keys.ts`, so the same definition serves `useQuery`, `prefetchQuery`, `ensureQueryData` and `setQueryData` with full typing:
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
      queryFn: ({ signal }) => getWorkout(id, { signal }),
    });
  ```
- Hooks in `<x>.queries.ts` are thin wrappers: `export const useWorkout = (id: string) => useQuery(workoutDetailQuery(id));`
- Query keys include **every variable** the `queryFn` uses (ids, filters, page size, search term). Keys are arrays, ordered general to specific, and serializable.
- Use `enabled` for dependent queries (`enabled: !!userId`). Never call hooks conditionally.
- Use `select` for derived or sliced data, so components re-render only on the slice they use.
- Mutations: put invalidation or cache updates in the hook (`onSuccess` / `onSettled`), not in components. Components handle UI only (navigate, toast) through `mutate(vars, { onSuccess })`.
- Use the standard `useQuery` state handling (`isPending` / `isError` / `data`), per `ui-design-system.mdc` sections 10–12. Don't mix in Suspense queries unless the project adopts Suspense across the board.

## 3. Zustand Standards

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

- Request functions live **only** in `features/<x>/api/<x>.api.ts`. They:
  1. Take typed params and an optional `{ signal }`.
  2. Call `apiClient`.
  3. Parse the response with Zod and map the DTO to the domain model.
  4. Return typed domain data, or throw `AppError`.
  ```ts
  export async function getWorkout(
    id: string,
    { signal }: RequestOptions = {},
  ): Promise<Workout> {
    const { data } = await apiClient.get(
      `/workouts/${encodeURIComponent(id)}`,
      { signal },
    );
    return workoutDtoSchema.parse(data); // schema includes .transform() to the domain model
  }

  export async function createWorkout(
    input: CreateWorkoutInput,
  ): Promise<Workout> {
    const body = createWorkoutRequestSchema.parse(input);
    const { data } = await apiClient.post("/workouts", body);
    return workoutDtoSchema.parse(data);
  }
  ```
- Request functions contain no React, hooks, stores, navigation, toasts or UI copy.
- Components and screens **never** import `<x>.api.ts` or `apiClient`. They use hooks from `<x>.queries.ts` only.
- URL path params are always encoded (`encodeURIComponent`). Query params go through Axios `params`, never string concatenation.
- Endpoint paths are defined once per feature (`WORKOUT_ENDPOINTS`) when reused.

## 5. API Contract

- The backend API documentation (OpenAPI/Swagger) is the source of truth. Zod schemas in `features/<x>/schemas/` mirror it **exactly**: field names, nullability, optionality, enums and formats.
- Keep the backend's DTO shape and the app's domain model separate. Map them in the schema with `.transform()` (e.g. `snake_case` to `camelCase`, ISO string to `Date`, cents to a formatted amount source), so the rest of the app never sees backend naming.
  ```ts
  export const workoutDtoSchema = z
    .object({
      id: z.string(),
      title: z.string(),
      duration_sec: z.number().int().nonnegative(),
      status: z.enum(["draft", "active", "done"]).catch("draft"),
      created_at: z.iso.datetime(),
      notes: z.string().nullable(),
    })
    .transform((dto) => ({
      id: dto.id,
      title: dto.title,
      durationSec: dto.duration_sec,
      status: dto.status,
      createdAt: new Date(dto.created_at),
      notes: dto.notes ?? undefined,
    }));

  export type Workout = z.output<typeof workoutDtoSchema>;
  ```
- Request bodies are validated with request schemas before sending. Request types come from those schemas.
- A contract change means updating the schema, the mapping and the tests in the **same PR**. If the backend publishes OpenAPI, prefer generating schemas and types (e.g. Orval / hey-api with Zod output) over writing them by hand, and never edit generated files.
- Backend error responses follow the documented error envelope, which is also parsed with Zod (section 10).

## 6. Request Cancellation

- Every `queryFn` passes TanStack Query's `signal` to Axios. Obsolete requests are then cancelled automatically when the key changes (search, filters), the component unmounts, or `cancelQueries` runs.
- Search and type-ahead: debounce input (`useDebounce`, ~300ms), put the debounced term in the query key, and use `placeholderData: keepPreviousData` to avoid flashing empty states.
- Call `await queryClient.cancelQueries({ queryKey })` before optimistic updates, so in-flight fetches don't overwrite the optimistic data.
- Requests made outside Query (rare: uploads, one-off actions) use an `AbortController` that is aborted in effect cleanup or on user cancel.
- Never cancel a non-idempotent mutation (POST payment, create) mid-flight to "retry". Let it settle.
- Cancelled requests map to `AppError` code `CANCELLED` and are **never** shown to users or reported as errors.

## 7. Retry Strategy

- TanStack Query is the **only** retry layer. No `axios-retry`, no hand-written retry loops.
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
- The token refresh is attempted **once** per 401 cycle. A failed refresh ends in logout, never a loop.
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
    z
      .object({ items: z.array(item), next_cursor: z.string().nullable() })
      .transform((p) => ({ items: p.items, nextCursor: p.next_cursor }));
  ```
- Infinite lists use `useInfiniteQuery`:
  ```ts
  export const useWorkoutHistory = (filters: HistoryFilters) =>
    useInfiniteQuery({
      queryKey: workoutKeys.list(filters),
      queryFn: ({ pageParam, signal }) =>
        getWorkoutHistory(
          { ...filters, cursor: pageParam, limit: PAGE_SIZE },
          { signal },
        ),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
      maxPages: MAX_CACHED_PAGES,
      select: (data) => data.pages.flatMap((p) => p.items),
    });
  ```
- FlashList triggers the next page with `onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}`, shows a footer loader while fetching, and does pull-to-refresh with `refetch`.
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
- `toAppError(error: unknown)` is the **single** normalization point:
  | Source                          | Code                                                                     |
  | ------------------------------- | ------------------------------------------------------------------------ |
  | `axios.isCancel` / `AbortError` | `CANCELLED`                                                              |
  | No response, network failure    | `NETWORK`                                                                |
  | `ECONNABORTED` / timeout        | `TIMEOUT`                                                                |
  | 400 / 422                       | `VALIDATION` (+ `fieldErrors` from envelope)                             |
  | 401 / 403 / 404 / 409 / 429     | `UNAUTHORIZED` / `FORBIDDEN` / `NOT_FOUND` / `CONFLICT` / `RATE_LIMITED` |
  | 426                             | `UPGRADE_REQUIRED` (show force-update screen)                            |
  | 5xx                             | `SERVER`                                                                 |
  | `ZodError`                      | `CONTRACT` (backend/app schema mismatch)                                 |
  | Anything else                   | `UNKNOWN`                                                                |
- Parse the backend error envelope with Zod (e.g. `{ error: { code, message, fields } }`, matching the documented shape) to extract `fieldErrors` and `requestId`.
- Forms map `fieldErrors` onto fields with React Hook Form's `setError(field, { message })`.
- User-facing messages come **only** from the code-to-message map (`ui-design-system.mdc` section 12). Never show `error.message` from the backend or Axios.
- Report errors once, centrally (`QueryCache` / `MutationCache` `onError` → `core/logger` / monitoring) with code, status, endpoint and `requestId`. Never include tokens, request bodies or personal health data. Skip reporting for `CANCELLED`, and for `UNAUTHORIZED` (handled by the refresh flow).

## 11. Runtime Validation

- Validate **all external data** at the boundary before it enters the app:
  | Source                                     | Where                                                  |
  | ------------------------------------------ | ------------------------------------------------------ |
  | API responses                              | `<x>.api.ts` → `schema.parse`                          |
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
- OTA updates (`expo-updates`) can ship JS-side contract fixes, but only within the same `runtimeVersion`. Native-dependent changes still need a store release (see `react-native-expo.mdc` section 6).
- Any breaking API change needs a coordinated backend plan (versioned endpoint or a compatibility window). The app never assumes all users are on the latest build.
