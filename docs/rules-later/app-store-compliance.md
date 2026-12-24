# App Store & Privacy Compliance

Apple and Google reject or remove apps for breaking the rules below. They apply to every feature that creates accounts, takes payments, asks for a permission, adds an SDK, or touches health data.
Related: `business-rules.md` (account deletion section 8, payments section 4, ownership section 1), `security-auth.md`, `git-deploy.md` (EAS Submit, analytics privacy section 11), `react-native-expo.md` (config plugins, CNG), `i18n-formatting.md` (localized permission text).
Store policies change several times a year. **Check the current Apple App Review Guidelines and Google Play policy pages before building anything in this file. Don't rely on memory.** If something here conflicts with the live policy, the live policy wins. Flag the conflict so this rule gets updated.

## 0. Rules at a glance

1. Anyone who can create an account can **delete it in the app**. On Android, they can also request deletion from a **public web page**.
2. Every data type the app or an SDK collects is listed in `docs/privacy/data-inventory.md`. The iOS privacy manifest, App Store privacy labels and Play Data safety form are filled in **from that file**. Adding an SDK or a collected field without updating it is a bug.
3. Ask for a permission only when the user takes the action that needs it, after an in-app explanation. The OS prompt text must name the specific feature.
4. **Gym memberships, PT sessions and other real-world services must not use** Apple In-App Purchase or Google Play Billing. **Digital features** sold in the app (premium content, the owner SaaS plan) **must use** them, unless a written exception from section 5 applies.
5. Health data (HealthKit / Health Connect) is opt-in, read only what a shipped feature uses, and never goes to analytics, ads or crash reports.
6. Native permission and entitlement changes go in `app.config.ts` via config plugins only (CNG). They need approval (`ai-development.md` section 3) and a new store build.

## 1. Current state (Dec 2026)

- `app.config.ts` has **no** `ios.infoPlist` purpose strings, no `ios.privacyManifests` and no permission plugins. The only native data plugins are `expo-secure-store` and `expo-sqlite`.
- No crash reporter is installed: `@sentry/react-native` is in neither `package.json` nor `app.config.ts` plugins. When one is added, crash data **must** be in the data inventory, the privacy manifest and Data safety.
- The `auth`, `profile`, `subscription` and `notifications` features have no working screens yet. Token storage and the API client exist in `src/core`. Build every new flow to this rule from the start.

## 2. Account deletion

### 2.1 Requirements (both stores)
- **Apple:** an app that supports account creation must let users **start account deletion from inside the app**. Deactivating, or "email support to delete", isn't enough.
- **Google Play:** you must provide **an in-app path and a public web link** where users can ask for their account and its data to be deleted without reinstalling the app. That URL goes in the Play Console Data safety form.
- Deleting an account deletes or anonymises the data tied to it. Data the law requires us to keep (payments, invoices, audit events; `business-rules.md` sections 4 and 11) is kept, and the app **says so before the user confirms**.

### 2.2 App flow (`features/profile`, route `profile/delete-account`)
1. **Find it:** Profile → Account → "Delete account", at most two taps from Profile. Never hide it behind support, a web view, or a member/owner role check.
2. **Explain** in plain language what gets deleted, what's kept and why (legally required financial and audit records), whether active memberships stop, and that it can't be undone. Copy comes from `t()`.
3. **Step-up authentication** (password re-entry or a fresh OTP), per `business-rules.md` section 8.
4. **Confirm** with a destructive button (`destructive` token) that names the action. No pre-checked boxes.
5. Call the backend deletion endpoint with an `Idempotency-Key`, then show the server's result: `deleted` or `scheduled` (with the date).
6. On success: clear SecureStore, reset every store, `queryClient.clear()`, close and delete every per-tenant SQLite DB, `analytics.reset()`, unregister the push token, then `router.replace('/(auth)/login')`.
- **Never** fake success locally (`ai-development.md` section 7). If the endpoint doesn't exist yet, the feature is **blocked**. Raise it as a backend dependency.

### 2.3 Edge cases (each needs a backend contract; ask, don't invent)
| Case | Required behaviour |
| --- | --- |
| User is a `Gym_Owner` | The backend returns `OWNER_TRANSFER_REQUIRED` (`business-rules.md` section 1). The app shows a guided next step (transfer ownership, or a backend "close gym" flow). It must **never be a dead end**: the user always has a path to finish deleting. |
| Active membership paid at the gym | Explain what happens (it ends, or follows the gym's refund policy from the server). The app never calculates refunds. |
| Active store subscription (section 5, owner plan) | Before confirming, tell the user that deleting the account doesn't cancel an Apple/Google subscription, and link to the store's subscription management page. |
| Sign in with Apple used (if added) | The backend revokes the Apple token through Apple's REST API as part of deletion. |
| Offline | Block the action with "Connect to the internet to delete your account". Never queue it in the outbox. |

### 2.4 Web deletion page
- The backend or web team hosts a public, non-geofenced URL (e.g. `https://fitmyfeat.com/account/delete`) that works without the app. It's listed in the Play Data safety form and linked from the privacy policy. Its URL lives in `core/config/env.ts`, not hardcoded.

## 3. Privacy disclosures

### 3.1 One data inventory
`docs/privacy/data-inventory.md` is the single source of truth. One row per data type:

| Data type | Source (feature / SDK) | Purpose | Linked to user? | Shared with third party? | Optional? | Retention / deletable? |
| --- | --- | --- | --- | --- | --- | --- |
| Email, name, phone | `auth`, `profile` | Account, gym membership | Yes | No | No | Deleted on account deletion |
| Membership & payment records | Backend | App functionality | Yes | Payment processor | No | Kept (legal) |
| Attendance / check-ins | `attendance` | App functionality | Yes | No | No | Anonymised on deletion |
| Body measurements, workouts, nutrition logs | `progress`, `workouts`, `nutrition` | App functionality | Yes | No | Yes | Deleted on deletion |
| Crash logs & diagnostics | Sentry (when installed) | App functionality / diagnostics | Per SDK config | Sentry | No | Vendor retention |
| Product analytics | `core/analytics` vendor | Analytics | Opaque `user_id` only | Vendor | Consent-gated | Vendor retention |
| Push token | `expo-notifications` | App functionality | Yes | Apple/Google push | Yes | Removed on logout/deletion |
| Health data (if section 6 ships) | HealthKit / Health Connect | Feature-specific | Yes | **Never** | Yes | Deleted on deletion |

- Update this file **in the same PR** that adds a collected field, an SDK or a permission. The PR template (`git-deploy.md`) adds a "Privacy inventory updated? yes / no-change" line.
- Before each store submission, the release owner checks that the App Store **App Privacy** answers and the Play **Data safety** form match the inventory (`git-deploy.md` release checklist).

### 3.2 iOS privacy manifest
- Configure it in `app.config.ts` under `ios.privacyManifests` (CNG). Never hand-edit `ios/PrivacyInfo.xcprivacy`.
- `NSPrivacyAccessedAPITypes`: list every required-reason API the app **or a static dependency** uses, with an approved reason code. Expo packages ship their own manifests, but Apple doesn't always merge static CocoaPods manifests, so copy the reasons into the app manifest. Start with what `expo-sqlite/kv-store` and the RN core use (UserDefaults, file timestamp, system boot time, disk space). After the first TestFlight upload, add anything Apple's "missing API declaration" email lists. Treat that email as a release blocker.
- `NSPrivacyCollectedDataTypes` mirrors the inventory. `NSPrivacyTracking: false`, with an empty `NSPrivacyTrackingDomains`. We don't track across apps, so there's no App Tracking Transparency prompt (`git-deploy.md` section 11). Any SDK that would make tracking `true` needs approval and an ATT prompt **before** it starts.
- Every new native SDK: check that it ships a privacy manifest, and record its data types in the inventory before it's installed (`ai-development.md` section 5 checklist).

### 3.3 Play Data safety & privacy policy
- Fill in the Data safety form from the inventory, including the **data deletion** questions and the web deletion URL.
- The privacy policy is a public HTML URL (not a PDF), linked in both store listings **and** inside the app (Profile → Legal, and the registration consent screen per `business-rules.md` section 8).
- Consent: analytics and other optional collection stay off until the user consents where the law requires it (India DPDP, GDPR; `git-deploy.md` section 11). Consent state is a persisted preference, and changing it takes effect immediately.

## 4. Permissions

### 4.1 Pattern (all permissions)
1. **Ask in context.** Request a permission when the user taps the feature that needs it (Scan QR, Add photo, Enable reminders, Connect Health). Never at launch, and never in onboarding before the user has seen the value.
2. **Pre-prompt screen or sheet** (`@gorhom/bottom-sheet`) explaining what we use it for and what happens if they say no, with **Continue** and **Not now**. Then the OS prompt. On iOS the OS prompt shows only once, so never waste it.
3. **Handle denial.** The feature degrades gracefully (manual entry instead of the QR scanner, no reminders). Show a "Open Settings" action only after a denial (`Linking.openSettings()`). Never block unrelated parts of the app.
4. Re-check the status on `AppState` `active` (users change it in Settings). Use the module's `get…PermissionsAsync()`. Never cache the result in Zustand.
5. Permission logic lives in one hook per permission in its feature (`useCameraPermission`, `useNotificationPermission`), built on the Expo module API for **SDK 58** (check the versioned docs, `AGENTS.md`).

### 4.2 OS prompt text (iOS purpose strings / Android rationale)
- Set it through each module's config-plugin option (e.g. the `expo-camera` plugin's `cameraPermission`). Never use `ios.infoPlist` for a key a plugin manages.
- Each string names **the specific feature and its benefit**. Generic text ("This app needs camera access") gets rejected under Apple 5.1.1.
- Localize the strings through Expo's `locales` config (`InfoPlist.strings`), using the same languages as `i18n-formatting.md`.

| Permission | Feature | iOS key (via plugin) | Android | Approved English text |
| --- | --- | --- | --- | --- |
| Camera | Scan the gym QR to check in; owner/trainer scans a member pass | `NSCameraUsageDescription` | `CAMERA` | "FitMyFeat uses the camera to scan your gym's QR code when you check in." |
| Photos (profile picture, progress photos) | Pick an image | **None**: use the system picker (`expo-image-picker` `launchImageLibraryAsync`), which needs no library permission | **No** `READ_MEDIA_IMAGES`. Play restricts broad photo access; use the system photo picker | n/a |
| Notifications | Class and membership reminders, check-in results | Requested at runtime | `POST_NOTIFICATIONS` (Android 13+) | Pre-prompt: "Get reminders before your class starts and before your membership expires." |
| Health (read) | Section 6 | `NSHealthShareUsageDescription` | Health Connect read permissions | "FitMyFeat reads your workouts and weight from Apple Health to show your progress alongside your gym sessions." |
| Health (write) | Section 6 | `NSHealthUpdateUsageDescription` | Health Connect write permissions | "FitMyFeat saves workouts you log at the gym to Apple Health." |

- **Don't** request location, contacts, microphone, Bluetooth, background location or exact alarms unless a shipped feature needs it **and** it's approved. Remove permissions that libraries add automatically but we don't use (`android.blockedPermissions` in `app.config.ts`), and check the merged manifest of every release build.
- Push payloads follow `business-rules.md` section 10: no health, payment or personal data on the lock screen.

## 5. In-app purchases — which payment path

### 5.1 Decision table
| What is being paid for | Example in FitMyFeat | Payment path |
| --- | --- | --- |
| A real-world service used outside the app | Gym membership plans, day passes, class/session bookings, PT packages | **External** (the gym's payment provider via the backend, or recorded cash/UPI). Apple: goods and services consumed outside the app. Google: physical services, and Google names **gym memberships** explicitly. **Must not** use IAP / Play Billing. |
| Real-time one-to-one service between two people | Live online PT sessions with a trainer | External is allowed under Apple 3.1.3(d) and the Google equivalent. Confirm per feature. |
| Digital content or features used in the app | Premium workout programs, meal plans, "FitMyFeat Pro" for members, extra in-app features | **Must use Apple IAP and Google Play Billing**, unless a regional exception (5.3) is used deliberately. |
| SaaS subscription for gym owners (software that runs the gym) | Owner plan unlocking members/reports/plans management | **Decision required (5.2).** By default it's a digital subscription that needs IAP / Play Billing. |

### 5.2 The owner plan — choose one, record it in an ADR (`docs/adr/`) before building `subscription`
- **A. Store billing:** StoreKit + Play Billing subscriptions (e.g. via `react-native-iap` or `expo-iap`; needs approval and a native build). The backend validates receipts and server notifications (App Store Server Notifications, Play RTDN) and is the **only** source of entitlement. The app never grants a plan from the purchase callback (`business-rules.md` section 4). Needs restore purchases, subscription terms on the paywall, and a link to manage or cancel.
- **B. Sold outside the app** (web or sales contract), with the app only **signing in** to an existing plan. The app shows no prices, buy buttons or links to purchase. Owners without a plan see a neutral "Your gym's plan is managed by your account administrator" message. This relies on Apple 3.1.3(b)/(c)/(f) style allowances. Check the current guideline text and expect review questions; put the justification in the App Review notes.
- **C. Hybrid:** B worldwide, plus external purchase links **only** where the store allows them (5.3).
- Until an ADR exists, the `subscription` feature **must not** show prices, purchase buttons or external payment links for digital plans.

### 5.3 Regional rules (check before using; they change often)
- **US storefront:** Apple allows buttons and links to external purchase pages, and Google has US-specific external-link and alternative-billing programmes with their own enrolment and fees.
- **EU/UK and other regions:** separate entitlements and programmes.
- Any external link for **digital** purchases is storefront-gated by the platform API (StoreKit storefront or Play country), behind a remote flag, and only after enrolment. Never gate it by device locale or IP.
- India (our primary market, INR): Google Play has offered alternative billing there under its own programme, with enrolment and fees. **Check the live policy** before deciding. On iOS, assume digital purchases use Apple IAP.

### 5.4 Pricing copy
- Never put digital-plan prices or "cheaper on our website" in the app, screenshots or store listing, except where 5.3 allows it. Apple's guideline 2.3.14 also bars specific or discounted pricing in App Store creative assets.
- Gym membership prices **are** shown (they're a physical service), formatted per `i18n-formatting.md`.

## 6. HealthKit / Health Connect (only if we decide to integrate)

Integration is **opt-in per user** and needs an approved ADR: data types, purpose per type, read or write. A new native dependency is required (e.g. `@kingstinct/react-native-healthkit` / `react-native-health-connect` with their Expo config plugins), plus a native build.

- **Scope:** request only the types a shipped feature displays or writes: workouts, steps, active energy, body weight, height. No heart rate, sleep, cycle or clinical records unless a feature needs them **and** they're approved.
- **Apple:**
  - Turn on the HealthKit entitlement via the config plugin. Set both purpose strings (table 4.2).
  - Apple Health data **must not** be used for advertising or data mining, shared with third parties without consent, or stored in iCloud.
  - Only show Health UI on devices where HealthKit is available.
  - Mention Apple Health on the store listing if a feature depends on it.
- **Google Play / Health Connect:**
  - Declare each permission in the manifest via the plugin.
  - Complete the **Health apps declaration** in Play Console, with a justification for **each** data type. Re-submit it whenever a type is added or removed.
  - Provide the **privacy policy rationale** screen that Health Connect opens (the plugin's rationale activity or route).
  - The privacy policy in Health Connect must be the same one linked on the Play listing.
- **Both:**
  - Health data is **never** sent to analytics, crash reports (`api-data.md`: no health data in monitoring), logs, push payloads or ads.
  - It's sent to our backend only if a feature needs server-side storage, and that's recorded in the inventory.
  - Disconnecting in-app stops reads immediately and offers to delete imported data. Account deletion deletes it.
  - Imported values are stored in canonical units (`i18n-formatting.md` section 6) and tagged with their source.
  - No medical claims or diagnoses. Fitness and wellness wording only, to stay out of the regulated medical category.

## 7. App Review readiness (common rejections for gym apps)

- **Demo access:** App Review notes give a working **demo gym tenant** with a member account and an owner account (credentials in App Store Connect and the Play Console app-access section, never in the repo), plus a QR code reviewers can scan, or an explanation of manual check-in. Reviewers can't see a gym-gated app without this (Apple 2.1).
- **No dead ends:** if someone downloads the app without a gym invite, they see what the app does and how to join or find a gym. Not a blank screen.
- **Sign-in options:** auth is email + password today. If Google or other third-party login is added, Apple requires an equivalent privacy-focused option (Sign in with Apple), plus token revocation on deletion (2.3).
- **No hidden or placeholder features:** no dormant features (Apple 2.5.19), "coming soon" screens or broken links (`ai-development.md` section 8). Feature-flagged-off features must be fully invisible.
- **Metadata:** screenshots show the real app, the age-rating questionnaire matches the content, and support and privacy URLs work.
- **Platform minimums:** new apps and updates on Google Play must target **Android 16 (API 36)** since 31 Aug 2026. Check the `targetSdkVersion` of every release build. Use the Xcode/iOS SDK that App Store Connect currently requires (EAS image for SDK 58).

## 8. Done checklist (add to `ai-development.md` section 9 / the release checklist)

- [ ] New account-creating, payment, permission, SDK or health change checked against the **live** store policy.
- [ ] `docs/privacy/data-inventory.md` updated. Privacy manifest, App Privacy and Data safety changes listed in the PR's release-impact section.
- [ ] Account deletion is reachable in-app, step-up auth works, the outcome comes from the server, and local data is wiped. The web deletion URL is current.
- [ ] Permissions are requested in context with a pre-prompt, specific localized purpose text, a denial fallback, and no unused permissions in the merged manifest.
- [ ] Payment path matches the section 5 table. No digital-plan prices or links outside the allowed storefronts.
- [ ] Health data (if any) is opt-in, minimal, and excluded from analytics, crash reporting and logs. The Health apps declaration is updated.
- [ ] Native config changes are made via `app.config.ts` plugins, approved, and marked **Requires native build** in the report.
