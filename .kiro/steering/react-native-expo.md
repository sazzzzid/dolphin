---
description: React Native & Expo platform rules — compatibility, New Architecture, Hermes, Expo Router, native modules, dev builds, lifecycle, safe areas, keyboard, deep linking
alwaysApply: true
---

# React Native & Expo

Platform: Expo SDK 58 · React Native 0.88 · New Architecture (mandatory) · Hermes · Expo Router · Continuous Native Generation (CNG) · `expo-dev-client`.
Targets: **iOS and Android** are first-class. Web (`react-native-web`) is secondary; native-only APIs must not crash web, but web parity is not required unless stated.

## 1. Expo Compatibility

- Install dependencies with `npx expo install <pkg>`, never `npm install <pkg>` for anything with native code or an Expo-managed version.
- `expo-*` packages must match the SDK line (`~58.x`). Never bump one `expo-*` package on its own.
- Before adding a library, check in this order:
  1. Is there an Expo SDK module for this? (`expo-image`, `expo-haptics`, `expo-network`…) Prefer it.
  2. Does it support the New Architecture? Check [reactnative.directory](https://reactnative.directory).
  3. Does it work with CNG? It needs a config plugin, or must need no native config at all.
  4. Is it maintained, and does it support both iOS and Android?
- After any dependency change, run `npx expo install --check` and `npm run doctor`. Both must pass.
- Upgrade the SDK with `npx expo install expo@^<next> --fix`, then work through the SDK changelog. Never hand-edit versions.
- Don't add libraries that duplicate the stack (see `coding-standards.mdc` section 6).

## 2. New Architecture

- The New Architecture (Fabric + TurboModules + bridgeless) is the **only** architecture on RN 0.88. Never set `newArchEnabled: false` or add legacy-architecture workarounds.
- Reject libraries that rely on the legacy bridge (`NativeModules` without TurboModule support, `UIManager` hacks, `requireNativeComponent` for unsupported components).
- Reanimated 4 + `react-native-worklets` require the New Architecture. Use worklets and shared values, not legacy `Animated` for complex animation.
- Don't use APIs that are removed or deprecated under bridgeless: `findNodeHandle` workarounds, `setNativeProps`, direct `UIManager` calls.
- React 19 concurrent features (`useTransition`, `useDeferredValue`, Suspense) are supported. Use them for expensive UI updates instead of manual `setTimeout` deferral.

## 3. Hermes Engine

- Hermes is the JS engine. Never set `jsEngine: 'jsc'` or add a JSC dependency.
- Write code that is compatible with Hermes:
  - No `eval`, `new Function`, or `with`.
  - Don't rely on `Function.prototype.toString()` returning source.
  - Check that `Intl` APIs you use are supported. Format dates and numbers through `shared/utils` so there is one place to fix them.
- Debug with React Native DevTools (press `j` in the Expo CLI), not the removed remote JS debugging.
- Profile performance with Hermes profiling in a **release-like** build. Never judge performance in dev mode.

## 4. Expo Router

- All navigation goes through Expo Router. Don't create `NavigationContainer` or call React Navigation navigators directly.
- Navigate with `<Link href>` for declarative links and `router.push` / `replace` / `back` for imperative navigation. Use `replace` after login, logout and onboarding so users can't navigate back into them.
- Turn on typed routes (`experiments.typedRoutes: true`) and use typed `href` objects:
  ```tsx
  router.push({
    pathname: "/workouts/[workoutId]",
    params: { workoutId: workout.id },
  });
  ```
- Read params with `useLocalSearchParams<{ workoutId: string }>()` in the route file and validate them with Zod before passing them to the screen. Use `useGlobalSearchParams` only when you need it.
- Guard auth with route groups + `Stack.Protected guard={isSignedIn}` (or `<Redirect />`) in `_layout.tsx`. Never put auth checks inside screens.
- Configure layouts in `_layout.tsx`: Stack options, tabs, modals (`presentation: 'modal'` / `'formSheet'`). Set screen titles with `<Stack.Screen options={...} />` in the screen or layout.
- Every app has `+not-found.tsx`. Route files that can crash export an `ErrorBoundary`.
- Navigation params carry IDs and small primitives only. Never pass whole objects. Load data by ID through TanStack Query.

## 5. Platform Compatibility

- Every feature must be built and checked on **both** an iOS simulator/device and an Android emulator/device before it's done.
- Handle platform differences, smallest first:
  1. Cross-platform API or Expo module (preferred).
  2. `Platform.select({ ios, android, default })` for small value differences.
  3. `Component.ios.tsx` / `Component.android.tsx` files for substantially different implementations (same exported API).
- Never use `Platform.OS === 'ios'` checks scattered through JSX. Centralize them.
- Android:
  - Edge-to-edge is always on. Layouts must handle the system bars (see Safe Area).
  - Handle the hardware back button. Expo Router handles stack back; custom modals and sheets must handle `BackHandler` or use components that do (`@gorhom/bottom-sheet`).
  - Test on a low-end device or emulator profile, and with large font scale.
- iOS: respect swipe-back gestures. Don't disable `gestureEnabled` without a reason. Test on notched and Dynamic Island devices.
- Respect accessibility and system settings on both platforms: font scaling (`allowFontScaling` stays on; cap with `maxFontSizeMultiplier` only where layout breaks), dark mode (`useColorScheme` + NativeWind `dark:`), reduced motion (Reanimated `useReducedMotion`).
- Guard native-only modules on web with `Platform.OS !== 'web'` or `.web.tsx` fallbacks.

## 6. Native Module Standards

- The project uses **CNG**. The `ios/` and `android/` folders are generated by `npx expo prebuild`, gitignored, and never edited by hand.
- All native configuration goes in `app.config.ts`: `plugins`, `ios.infoPlist`, `android.permissions`, `ios.entitlements`, `android.intentFilters`, and so on.
  ```ts
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-sqlite',
    ['expo-notifications', { icon: './assets/images/notification-icon.png', color: '#16A34A' }],
    ['expo-splash-screen', { image: './assets/images/splash.png', backgroundColor: '#FFFFFF' }],
  ],
  ```
- If a library needs native changes and has no plugin, write a local config plugin in `plugins/` (typed, using `@expo/config-plugins`). Never patch the generated native projects.
- Write custom native code as a local Expo Module (`npx create-expo-module --local`, in `modules/`) using the Expo Modules API (Swift/Kotlin).
- Permissions:
  - Request them at the moment of use, not at launch, and explain why before the system prompt.
  - Every iOS permission needs a clear usage-description string in `infoPlist`. Declare only the Android permissions you actually use, and block unused ones with `android.blockedPermissions`.
  - Handle the `denied` and `undetermined` states, and offer `Linking.openSettings()`.
- Secrets: only `EXPO_PUBLIC_*` vars reach the JS bundle, so they are public. Never put private keys in the app. Native build secrets go in EAS secrets.
- **OTA updates (`expo-updates`)**: any change to native code, plugins, permissions or native dependencies needs a **new binary build**, never an OTA update. Use `runtimeVersion: { policy: 'fingerprint' }` so incompatible updates are never delivered.

## 7. Expo Go Restrictions

- The standard workflow is **development builds** (`expo-dev-client`), not Expo Go.
  - Local: `npx expo run:ios` / `npx expo run:android`
  - EAS: `eas build --profile development` (simulator + device profiles in `eas.json`)
- Rebuild the dev client after you:
  - add or remove a native dependency,
  - change `plugins`, permissions, entitlements, `scheme`, icons or splash,
  - upgrade the Expo SDK.

  JS-only changes only need Metro (`npx expo start`).

- These always need a development build: push notifications (`expo-notifications` remote push), custom config plugins, local Expo Modules, universal/app links, and any library not bundled in Expo Go.
- Never suggest "test it in Expo Go" as validation. Never downgrade an implementation just to make it run in Expo Go.
- Final verification of performance, animations, Skia, notifications and deep links happens in a **preview/release build** (`eas build --profile preview`).

## 8. App Lifecycle

- Track lifecycle with `AppState` (`active` | `background` | `inactive`; `inactive` is iOS only) through one shared hook, `shared/hooks/useAppState.ts`. Don't add ad-hoc listeners in screens. Always remove subscriptions.
- Wire TanStack Query to the lifecycle once, in `core/query`:
  ```ts
  AppState.addEventListener("change", (status) =>
    focusManager.setFocused(status === "active"),
  );
  ```
  This refetches stale data on resume. Use `useRefreshOnFocus` for screen-focus refetch (`useFocusEffect` from Expo Router).
- Timers and workouts: never rely on JS timers running in the background. Persist `startedAt` (timestamp) and recompute elapsed time on `active`.
- On `background`:
  - Save in-progress drafts (workout session, meal log, forms) to SQLite.
  - Pause animations, Skia canvases and polling.
  - Don't start network-heavy work.
- On `active`: refresh the session/token if it's near expiry, check `expo-updates` (`checkForUpdateAsync`) per the update strategy, and re-check permissions that might have changed in Settings.
- Real background work (sync, scheduled jobs) needs `expo-background-task` / `expo-task-manager` and a dev build. Don't fake it with timers.
- Notifications:
  - Register listeners once at the root.
  - Handle both warm taps (`addNotificationResponseReceivedListener`) and cold starts (`useLastNotificationResponse` / `getLastNotificationResponseAsync`).
  - Route through Expo Router, using a URL in the notification `data`.
- Splash: call `SplashScreen.preventAutoHideAsync()` at module scope in the root layout, then hide the splash only after fonts, the auth session and critical config are ready.

## 9. Safe Area Standards

- `SafeAreaProvider` (from `react-native-safe-area-context`) wraps the app once in `AppProviders`.
- Never use `SafeAreaView` from `react-native` (it's deprecated and iOS-only). Use `react-native-safe-area-context`.
- Who handles which edge:
  | UI                                    | Handles insets                                                                                       |
  | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
  | Stack header (Expo Router)            | Top inset automatically; don't add more                                                              |
  | Tab bar                               | Bottom inset automatically                                                                           |
  | Headerless screens                    | `shared/components/layout/Screen` with an explicit `edges` prop                                      |
  | Scroll content                        | `contentContainerStyle` padding from `useSafeAreaInsets()`, so content scrolls under the system bars |
  | Bottom sheets / FABs / sticky footers | Add `insets.bottom` (`bottomInset` on `@gorhom/bottom-sheet`)                                        |
  | Full-screen media / Skia              | Intentionally edge-to-edge; only controls respect insets                                             |
- Choose edges deliberately (`edges={['top']}`). Never double-pad, e.g. a header and a top inset together.
- Status bar: `<StatusBar style="auto" />` from `expo-status-bar`, matching the theme. Set the root background with `expo-system-ui` so no white flash appears during navigation or rotation.
- NativeWind safe-area utilities (`pt-safe`, `pb-safe`) are allowed and need `SafeAreaProvider`.
- Test on iPhone with a notch/Dynamic Island, iPhone SE (no notch), Android with gesture navigation, and Android with 3-button navigation.

## 10. Keyboard Management

- Every screen with inputs must keep the focused input and the primary action visible when the keyboard is open, on both platforms.
- Use one shared wrapper, `shared/components/layout/KeyboardAvoider`. Don't configure `KeyboardAvoidingView` ad hoc in screens.
  - Baseline: `KeyboardAvoidingView` with `behavior={Platform.OS === 'ios' ? 'padding' : undefined}`, plus `keyboardVerticalOffset` equal to the header height. Android is edge-to-edge and resizes.
  - For complex forms and sticky footers, use `react-native-keyboard-controller` (`KeyboardAwareScrollView`, `KeyboardStickyView`). Add it with `npx expo install`; it needs a dev build.
- Scrollable forms: `keyboardShouldPersistTaps="handled"` and `keyboardDismissMode="interactive"` (iOS) / `"on-drag"`.
- Dismiss the keyboard when the user taps outside it (`Keyboard.dismiss` via `Pressable`/`TouchableWithoutFeedback` wrapper), and on submit.
- Input chaining: set `returnKeyType="next"` and focus the next field's ref in `onSubmitEditing`. The last field uses `returnKeyType="done"` / `"go"` and submits.
- Set the right `keyboardType` (`numeric`, `decimal-pad`, `email-address`), `autoCapitalize`, `autoComplete` and `textContentType` so autofill and password managers work.
- Inside bottom sheets, use `BottomSheetTextInput` with `keyboardBehavior="interactive"` and `android_keyboardInputMode="adjustResize"`.
- Test with a hardware keyboard off, with different keyboard heights (emoji, suggestions), and in landscape if it's supported.

## 11. Deep Linking

- Custom scheme: `scheme: 'fitmyfeat'` in `app.config.ts`. Don't change it after release.
- Universal / App Links for `https://<domain>`:
  - iOS: `ios.associatedDomains: ['applinks:<domain>']` + `apple-app-site-association` hosted on the domain.
  - Android: `android.intentFilters` with `autoVerify: true` + `/.well-known/assetlinks.json`.
- Expo Router maps URLs to files automatically, so the URL structure **is** the route structure. Renaming or moving a route file is a breaking change for existing links. Keep a redirect or rewrite instead.
- Rewrite or redirect legacy and external URLs in `src/app/+native-intent.tsx`. Never parse URLs by hand in screens.
- Every deep-linked route must:
  - Validate params with Zod and show not-found/error UI for bad input.
  - Work from a cold start, with no prior navigation state.
  - Respect auth. Unauthenticated users go to login, then return to the original destination after signing in.
- Build URLs with `Linking.createURL()` (expo-linking) or typed `href`s. Never hardcode a scheme string.
- Notification payloads and emails carry a path (`/workouts/123`). The handler routes with `router.push(data.url)` after validating it.
- OAuth / in-app browser: `WebBrowser.openAuthSessionAsync` with a redirect URL from `Linking.createURL('auth/callback')`.
- Test every link on both platforms (cold and warm start):
  ```bash
  npx uri-scheme open "fitmyfeat://workouts/123" --ios
  npx uri-scheme open "fitmyfeat://workouts/123" --android
  ```
