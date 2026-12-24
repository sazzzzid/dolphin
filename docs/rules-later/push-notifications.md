# Push Notifications

The full flow: permission → channels → token registration → receiving → tap handling → logout.
Stack: `expo-notifications` (SDK 58) · Expo Router · TanStack Query · Zod · EAS-managed APNs/FCM credentials.
Related: `business-rules.md` section 10 (what we send, payload contents, categories), `security-auth.md` sections 2 and 5 (logout, tenant checks), `react-native-expo.md` sections 6–8 and 11 (plugins, dev build, lifecycle, deep links), `app-store-compliance.md` section 4 (permission pattern, data inventory), `i18n-formatting.md` (channel names, copy), `testing-quality.md`.
Check the versioned docs before you write code (`AGENTS.md`). The API names below are from the SDK 58 docs.

## 0. Rules at a glance

1. **Never ask for notification permission on first launch** or during onboarding. Ask when the user does something notifications help with, after an in-app explanation.
2. Create Android channels at startup, before any permission request or token call.
3. Register the push token with the backend only when the user is **signed in and permission is granted**. Re-register on sign-in, when the token rotates, and when it's stale.
4. Every payload is validated with Zod and checked against the user's tenants before anything is shown or routed. The payload is a pointer, never data.
5. One notification observer at the root handles cold-start and warm taps the same way, after auth is ready.
6. On logout, **unregister the token with the backend before the session is revoked**, then clear scheduled and delivered notifications.
7. Remote push needs a development or preview build. Expo Go can't test it (`react-native-expo.md` section 7).

## 1. Current state and setup

- `src/core/notifications/index.ts` and `src/features/notifications/index.ts` are empty. `expo-notifications` is installed, but `app.config.ts` has **no** `expo-notifications` plugin entry and no `extra.eas.projectId`.
- Before the first notification task, add this to `app.config.ts`. It's a native change, so it needs approval and a new build:
  ```ts
  ['expo-notifications', {
    icon: './assets/images/notification-icon.png',   // Android: 96×96, all-white on transparent
    color: '#…',                                      // from theme token `primary`, not a raw guess
    defaultChannel: 'transactional',
    enableBackgroundRemoteNotifications: false,        // no silent/background pushes (section 6.4)
  }],
  ```
  Derive `extra.eas.projectId`, the push credentials and the bundle ID per `APP_ENV` (`git-deploy.md`), so dev, preview and production never share tokens.
- **Decision needed (ADR) before building:** which token the backend uses.
  - **Expo push token** (`getExpoPushTokenAsync({ projectId })`): the backend sends through the Expo Push Service.
  - **Native device token** (`getDevicePushTokenAsync`): the backend talks to FCM/APNs directly.
  - The registration contract (section 4) is the same either way, with a `kind` field. Don't mix both kinds in one environment.

### Module layout
```
src/core/notifications/
  channels.ts        # channel ids + setNotificationChannelAsync (section 3)
  handler.ts         # setNotificationHandler (foreground behaviour)
  permissions.ts     # getPermissionStatus / requestPermission (normalised iOS/Android)
  token.ts           # getPushToken, addPushTokenListener wrapper
  payload.ts         # Zod schema for notification data (section 6.1)
  index.ts
src/features/notifications/
  fetchers/notifications.fetchers.ts  # registerDevice / unregisterDevice / preferences endpoints
  hooks/usePushRegistration.ts  # register + refresh logic (section 4)
  hooks/useNotificationObserver.ts  # tap routing (section 7)
  hooks/useNotificationPermission.ts
  components/EnableNotificationsSheet.tsx
  screens/NotificationSettingsScreen.tsx
```
`core/notifications` wraps the SDK and has no feature knowledge. Routing, API calls and UI live in `features/notifications`, wired in `providers/` / the root layout.

## 2. Asking for permission

### 2.1 When
| Allowed moment (user-initiated, value is obvious) | Pre-prompt copy (via `t()`) |
| --- | --- |
| After the first booking is confirmed | "Get a reminder before your class and hear if it changes." |
| Membership screen: "Remind me before it expires" | "We'll tell you 7, 3 and 1 days before your membership ends." |
| Owner: first time on the members/approvals screen | "Get notified when someone asks to join your gym." |
| Creating a personal workout reminder (local) | "Allow notifications so your reminder can go off." |
| Notification settings: turning a category on | — (the toggle is the explanation) |

- **Never** on first launch, on the login/register screens, during onboarding, on the splash, or on a timer.
- Show `EnableNotificationsSheet` (bottom sheet) first, with **Turn on** and **Not now**. Call the OS prompt only after **Turn on**. On iOS the system prompt shows only once.
- "Not now" sets `notificationPromptDeferredAt` in the preferences store. Don't show the sheet again for 14 days, or until the user starts one of the moments above themselves. Never more than 3 times in total.
- iOS provisional (quiet) authorisation (`allowProvisional`) isn't used unless approved. If it is, the app treats `PROVISIONAL` as granted for registration.

### 2.2 Reading the status
- `permissions.ts` returns one value: `'granted' | 'denied' | 'undetermined' | 'provisional'`. On iOS read `ios.status`, not the root `status`.
- Re-check on `AppState` → `active` (users change it in Settings). Never cache it in persisted state.
- If the status is `denied`, in-app places that rely on notifications show "Notifications are off — Open Settings" (`Linking.openSettings()`). Don't show the sheet again.
- If permission goes from granted to denied, call `unregisterDevice` (section 4.3), so the backend stops sending to a dead token.

### 2.3 Android specifics
- Android 13+ needs the runtime `POST_NOTIFICATIONS` permission, and **the prompt doesn't appear until a channel exists**. That's why channels are created at startup (section 3).
- Don't request `SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM`. Personal reminders use inexact scheduling unless an approved feature needs exact times.

## 3. Android notification channels

- Create channels **at every app start** in `core/notifications/channels.ts`. Creating a channel that already exists is a no-op. It runs before any permission or token call and doesn't prompt.
- Channel ids are **stable constants** and match the server's notification categories (`business-rules.md` section 10). The server sends the `channelId` for each push. A push without one lands in `defaultChannel`.

| Channel id | Used for (server types) | Importance | User can disable? |
| --- | --- | --- | --- |
| `transactional` | Membership activated/renewed/expiring/expired, payment succeeded/failed/refunded, booking confirmed/cancelled/class changed, check-in confirmed | `HIGH` | Yes (Android always allows it); we explain the risk |
| `security` | Role granted/removed, ownership transfer, new sign-in | `HIGH` | Yes, as above |
| `operational` | Owner: new member, pending approval, daily digest | `DEFAULT` | Yes |
| `announcements` | Gym announcements (marketing/info) | `DEFAULT` (no sound) | Yes; also opt-out in the in-app settings |
| `reminders` | Local personal reminders (workouts) | `HIGH` | Yes |

- Channel **names and descriptions** are user-facing. They come from `t('notifications:channels.<id>.name')` and are updated again when the language changes (only name and description can change after creation).
- Importance, sound and vibration **can't be changed** after a channel is created. To change them, create a new id (`transactional_v2`), delete the old one with `deleteNotificationChannelAsync`, and tell the backend to send the new id. That's a coordinated release.
- Don't create a channel per gym or per event. Users manage channels in system settings, so keep the list short and meaningful.
- Badge count: the server sends `badge` on iOS. The app sets it to 0 (`setBadgeCountAsync(0)`) when the notifications inbox opens. Badge setting returns `false` on iOS without badge permission, which is fine.

## 4. Token registration and refresh

### 4.1 When to register
`usePushRegistration()` runs in the signed-in app layout. It registers when **all** of these are true: the auth status is `signedIn`, the permission is `granted` (or `provisional`), and it's on a real device (`expo-device`; skip simulators for remote push). It also re-registers when any of these happens:

| Trigger | Action |
| --- | --- |
| Sign-in completes (including after account switch) | Register |
| Permission just granted | Register |
| `addPushTokenListener` fires (token rotated by APNs/FCM) | Register the new token immediately |
| App becomes `active` and the last successful registration is > 7 days old, **or** app version, OS locale or timezone changed | Register (refresh) |
| Language changed in-app | Register (the server localises copy) |

- Registration is **deferred until after the first screen is interactive** (`animation-performance.md` section 11). It never blocks rendering or navigation.
- `getExpoPushTokenAsync` makes a network call. Wrap it in try/catch with exponential backoff (3 attempts). A failure logs a warning without the token and retries on the next trigger. It's never shown to the user.

### 4.2 Contract (confirm with the backend; don't invent fields)
```ts
// POST /me/devices   (idempotent upsert keyed by installationId)
{
  installationId: string,     // random UUID created once per install, kept in kv-store
  token: string,
  kind: 'expo' | 'fcm' | 'apns',
  platform: 'ios' | 'android',
  appVersion: string, buildNumber: string,
  locale: string,             // BCP-47, from i18n
  timeZone: string,           // device IANA zone
}
// DELETE /me/devices/:installationId
```
- One device record per `installationId`, **user-scoped, not tenant-scoped**. The server fans out per tenant and puts `tenantId` in each payload.
- Store only `{ installationId, lastRegisteredAt, lastTokenHash, appVersion }` in kv-store (`core/storage`). The raw token isn't persisted, logged or sent to analytics (`security-auth.md` section 9).
- The server removes tokens that APNs/FCM report as invalid. The app doesn't try to detect dead tokens itself.

### 4.3 Unregistering
| Event | Action |
| --- | --- |
| User logs out | Section 8 |
| Account deleted | The backend deletes all device records; the app then wipes local state (`app-store-compliance.md` section 2) |
| Permission becomes `denied` | `DELETE /me/devices/:installationId` (best effort) |
| Session revoked (403 `ACCOUNT_DISABLED` / refresh failed) | The app can't call the API. The backend must drop that user's device records when it revokes sessions (backend requirement). The app still runs the local cleanup in section 8 |

- **Don't** call `unregisterForNotificationsAsync()` on logout. It unregisters the app from the OS push service, so the next user on the device wouldn't get pushes until a reinstall or restart edge case. Removing the server record is enough.

## 5. Receiving while the app is running (foreground)

- Set `setNotificationHandler` **once** at module scope in `core/notifications/handler.ts` (imported by the root layout). It must answer within 3 seconds:
  ```ts
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      const parsed = notificationDataSchema.safeParse(n.request.content.data);
      if (!parsed.success || isDuplicate(parsed.data.eventId) || !isAllowedTenant(parsed.data.tenantId))
        return { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false };
      return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: parsed.data.type !== 'announcement', shouldSetBadge: true };
    },
  });
  ```
  `isAllowedTenant` accepts `'personal'` (the user's own reminders) and the user's gyms. Without the first case, reminders never show.
  Use `shouldShowBanner` / `shouldShowList`. **`shouldShowAlert` is deprecated.**
- `addNotificationReceivedListener` (registered once at the root) invalidates the Query keys for the notification `type`, so open screens refresh (e.g. `payment.*` → the payments and membership keys). It never writes payload data into the cache.
- If the user is already on the screen the notification points to, invalidate and suppress the banner (return `false`s) instead of showing a duplicate.
- De-duplicate by `eventId`: keep an in-memory LRU of the last 100, plus kv-store across cold starts. Track **received** and **tapped** events separately, or tapping a banner that was just shown is dropped as a duplicate.

## 6. Payload

### 6.1 Schema (`core/notifications/payload.ts`)
```ts
export const notificationDataSchema = z.object({
  v: z.literal(1),
  eventId: z.string().min(1),
  tenantId: z.string().min(1),
  type: z.enum(NOTIFICATION_TYPES).catch('unknown'),   // tolerant reader
  url: z.string().startsWith('/').max(512),           // app path, never a full URL
});
```
- Contents follow `business-rules.md` section 10: `eventId`, `tenantId`, `type`, path. **No** amounts with personal details, health data, tokens or names beyond the visible title and body.
- Title and body are written and localised by the server (it has the user's `locale` from registration). The lock screen shows them, so they follow the same privacy rule: "Your payment was received", not "₹2,500 paid by Rahul for Gold plan".

### 6.2 Validating the destination
- `url` must match an allowlist of route patterns (`NOTIFICATION_ROUTES`, typed against Expo Router routes). Anything else goes to the notifications inbox. Never call `router.push` with an unchecked string (`security-auth.md` section 7).
- Route params are validated again by the route file (`react-native-expo.md` section 11).

### 6.3 Local notifications
- Only for user-created personal reminders, on the `reminders` channel, with business facts never stated (`business-rules.md` section 10). The payload uses the same schema, with `tenantId` set to the active tenant or `'personal'`.

### 6.4 Background and silent pushes
- None. `enableBackgroundRemoteNotifications` stays `false`, and there's no `registerTaskAsync`. Sync is triggered on app open instead (`offline-database.md`). Adding background pushes needs an ADR and a native build.

## 7. Handling a tap: app closed vs running

### 7.1 One observer, three states
| App state when tapped | How we get the response | Handling |
| --- | --- | --- |
| **Killed** (cold start) | `getLastNotificationResponseAsync()` / `useLastNotificationResponse()` once the root mounts | Wait for auth bootstrap → route → `clearLastNotificationResponseAsync()` |
| **Background** (warm) | `addNotificationResponseReceivedListener` | Route immediately (auth is already ready) |
| **Foreground** (banner tapped) | `addNotificationResponseReceivedListener` | Same as background |

`useNotificationObserver()` lives in the root layout, **inside** `AppProviders`, so it has Query, auth and router. It registers both sources once and sends them to one `handleNotificationResponse(response)`:

1. `safeParse` the data. If invalid → open the notifications inbox and log the issue paths only.
2. **De-duplicate** by the notification request identifier **and** `eventId`. The cold-start response and the listener can both deliver the same tap, so handle it once. Then clear the last response.
3. **Wait for auth.** While the status is `bootstrapping`, queue the target (in memory) and keep the splash. If the user is `signedOut`, keep the target as `pendingRedirect`, go to login, and after sign-in route to it (`react-native-expo.md` section 11).
4. **Tenant check.** `'personal'` skips this step. Otherwise, if `tenantId` isn't one of the user's memberships, drop it and go home. If it isn't the active tenant, show the switch prompt (`security-auth.md` section 5). After switching (the standard tenant-switch flow), route.
5. **Route.**
   - Cold start: `router.replace` to the tab root for that area, then `router.push(url)`, so Back goes somewhere sensible.
   - Warm: `router.push(url)`. If already on that exact route, just refetch.
6. **Refetch.** The destination screen fetches fresh data (`refetchOnMount` / invalidate the keys for that type). The screen never renders from payload data (`business-rules.md` section 10).
7. Track `notification_opened { type, app_state: 'cold' | 'warm' }`. No ids or content.

- Don't attach listeners in screens. Remove the subscriptions on unmount.
- Action buttons (categories via `setNotificationCategoryAsync`) aren't used until approved. If added, ids avoid `:` and `-`, and each action is a server-confirmed intent sent with an `Idempotency-Key`.

## 8. Logout (and account switch)

Run this inside the logout sequence in `security-auth.md` section 2, **before** `POST /auth/logout` revokes the session:

1. `DELETE /me/devices/:installationId`. Best effort, with a 3-second timeout. A failure doesn't block logout; the backend also cleans up on session revoke.
2. `cancelAllScheduledNotificationsAsync()`. Personal reminders belong to that user.
3. `dismissAllNotificationsAsync()`. Delivered notifications for the previous user must not stay in the tray.
4. `setBadgeCountAsync(0)`.
5. Clear the `eventId` de-dupe store, any `pendingRedirect`, and `lastRegisteredAt` / `lastTokenHash`. **Keep** `installationId`; it belongs to the install, not the user.
6. Continue the normal logout (revoke, wipe secure storage, reset stores, `router.replace` to login).

- Signing in as a different user re-registers the same `installationId` under the new user. The backend upsert moves the device record.
- Tenant switch: the token stays. Dismiss delivered notifications from the previous tenant if they can be identified (`tenantId` in `request.content.data`). Notifications that arrive for a non-active tenant follow section 7, step 4.

## 9. In-app notification settings

- `NotificationSettingsScreen` shows one toggle per **server** category, with preferences stored on the backend (`GET/PUT /me/notification-preferences`). Transactional and security can't be fully turned off; explain why (`business-rules.md` section 10).
- If the OS permission is off, show a banner at the top with **Open Settings**. The toggles stay visible but are disabled.
- Android: link to the system channel settings for fine control (`Linking.openSettings()`).

## 10. Testing

- **Unit:** payload schema (valid, unknown `type` → `'unknown'`, bad `url` rejected), the route allowlist, de-dupe, the permission-status normaliser, and the re-register decision (7-day / version / locale triggers).
- **Integration (RNTL + MSW):** registration called once after sign-in with permission granted; not called when denied; rotation listener re-registers; logout calls `DELETE` before `/auth/logout` and dismisses notifications; a cold-start response is routed only after auth is ready, and only once.
- **Manual, on a preview build, both platforms** (`testing-quality.md` release checklist):
  - Tap from killed, background and foreground.
  - Signed-out tap → login → destination.
  - Wrong-tenant tap → switch prompt.
  - Android channels visible with localised names.
  - Permission denied → settings banner.
  - Logout → no more pushes, tray cleared.
  - Send with the Expo push tool or the backend's staging sender.

## 11. Done checklist

- [ ] No permission prompt on first launch or in onboarding. Pre-prompt sheet, "Not now" back-off, denied → Settings banner.
- [ ] Channels created at startup with stable ids matching server categories, and localised names.
- [ ] Token registered only when signed in and permitted; refreshed on rotation, staleness, version or locale change; raw token never logged or persisted.
- [ ] Foreground handler uses `shouldShowBanner` / `shouldShowList`, validates, de-dupes and checks the tenant.
- [ ] One root observer handles cold and warm taps once, waits for auth, checks the tenant, validates the route, and refetches.
- [ ] Logout unregisters before revoke, cancels scheduled notifications, dismisses delivered ones and clears the badge.
- [ ] `app.config.ts` changes approved and marked **Requires native build**. Data inventory lists the push token (`app-store-compliance.md` section 3).
