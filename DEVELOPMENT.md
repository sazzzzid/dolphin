# Development

## Architecture snapshot

Expo SDK 58 app. Routes are files in `src/app`. Providers compose gesture handling, safe area, TanStack Query, the theme, and bottom sheets. Features are vertical slices under `src/features`. Infrastructure is under `src/core`. Shared UI and theme live under `src/shared`.

State ownership today:

- Server data: TanStack Query. The profile (`['profile', userId]`) is read once after sign-in, before the first page opens.
- Profile answers: `useProfile` in `features/profile` gives the saved answers with the unsaved ones on top. Saves go through one queue (`saveQueue.service.ts`): one request at a time, in the background.
- Client preferences: `usePreferencesStore` (theme), persisted with expo-sqlite kv-store.
- Session: `useSessionStore` in `core/auth` holds the login status and user, never tokens. `core/auth/session.ts` is the only code that changes it.
- Secrets: the refresh token and the last email are in SecureStore. Signing out removes both. The access token is in memory only.

Dependency direction: `app` → `providers` → `features` → `core` → `shared`.

Start page: `getProfileStart` (`features/profile`) decides, and `startPath` (`features/auth`) turns it into an address. Complete → `/home`, some answers → the first open question, none → `/join-gym`. The app draws no signed-in page before the profile is there.

Texts: `src/locales/en/*.json`, one file per feature, read with `t()`. `src/core/i18n` sets up `i18next` and picks the language of the phone. Form schemas and error services return translation keys, and `useErrorText` turns them into text. Dates go through `useFormatters` (`features/preferences`). A new language needs its catalog files, a line in `resources.ts` and in `useFormatters`, and its code in `app.config.ts`.

Theme colors are semantic tokens (`primary`, `muted`, `destructive`, `background`, `foreground`) applied as CSS variables. Tailwind keeps the default spacing scale. Radius is `sm` / `md` / `lg` / `xl`. Signed-in pages use Barlow Condensed and Inter with taller buttons, through `TypefaceContext` in `(app)/_layout.tsx`. Sign in and sign up keep the phone's font. Third-party `className` support is registered in `src/shared/theme/interop.ts`. The first render uses the default theme so web hydration matches; the saved preference applies after mount.

## Feature status

| Feature | Status | Notes |
| --- | --- | --- |
| auth | in progress | Launch, sign in, sign up, email verification, password reset and a basic account page with sign out. Missing: "Sign out of all devices". |
| gym | in progress | `/join-gym`: codes on the membership card, waiting, approved, rejected, cancelling and every error. **It talks to a mock** (`fetchers/joinRequest.mock.ts`, which lists the test codes). |
| onboarding | in progress | All 13 questions of profile setup, "Check your details" and the plan (`/profile-setup/[step]`), saved in the backend and resumed on any phone. Missing: calories in the plan. |
| home | in progress | Header, footer and four tabs (`/home`, `/workouts`, `/progress`, `/shop`). Home is empty until it is designed, the other tabs only have a title. The streak is always 0 and the bell does nothing. Check-in opens `/join-gym` without a gym, and only Home with one. No QR code yet. |
| workouts | planned | No folder yet. |
| nutrition | planned | No folder yet. |
| progress | planned | No folder yet. |
| profile | in progress | Data only: loading, saving and resuming the answers, also offline. The Profile page has no screen yet. |
| notifications | planned | No folder yet. |
| subscription | planned | No folder yet. |
| preferences | in progress | Theme preference store, used by `ThemeProvider`, and `useFormatters` for dates. No language setting yet, because there is only English. |

## Data & versions

- SQLite `user_version`: none. No migrations.
- Unsaved profile answers: SecureStore key `profile_answers`, as JSON with the user's id. Each one is removed once the backend has it. Removed on sign-out, and when another user signs in. Answers of the earlier version have the same shape, and are uploaded.
- Join request: TanStack Query key `joinRequest`. Production builds never use the mock: sending then shows a server error.
- Persisted Zustand: `preferences` version 1 (theme only).
- API version: `v1` (`src/core/config/env.ts`).
- Runtime: Expo SDK 58, React Native 0.88, React 19.

## Dependencies & environment

- Fonts: four files in `assets/fonts`, put into the app by the `expo-font` plugin. `expo-haptics` is used through `core/haptics`.
- `i18next` and `react-i18next` for texts, `expo-localization` for the language of the phone (native).
- Added `clsx` and `tailwind-merge` for `cn`.
- Env vars: `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_API_URL`, and optional `EXPO_PUBLIC_SUPPORT_EMAIL`. Copy `.env.example` to `.env.local`.
- `@sentry/react-native` is listed in `app.config.ts` plugins but is not installed.

## Backend dependencies

- `dolphin-backend` `/v1/auth/*`: all ten endpoints have a fetcher and a hook. screens use all of them except `logout-all`. Only `core/auth` calls `/auth/refresh` and `/auth/session`.
- Email links open `/verify-email` and `/reset-password` on `FRONTEND_URL`. Nothing opens the app from there yet, so both screens are only reachable with a `fitmyfeat://` link.
- Joining a gym: `dolphin-backend` has no endpoint for join requests. The app needs to: send both codes (accepted with the gym's name, or refused: no match, MEM code already used, gym closed, too many attempts with a waiting time), read the current request (waiting, approved, or rejected with the owner's message), and cancel it. Wrong codes must get one shared answer, and attempts must be limited. The owner needs a way to answer on the admin website. The code formats come from `fitmyfeat-backend`: a gym code is `0427`, a member code is `MEM-0163`.
- Profile setup: `GET` and `PATCH /v1/me/profile`. Only `profile.schema.ts` knows how the API writes the values. Every save of `health` records a new consent, so an unchanged answer is never sent again. The member's name from an approved join request (`memberName`) is still a sample in the mock. `fitmyfeat-backend` keeps only the day and month of a member's birthday, not the year.

## Tech debt & known issues

- ESLint doesn't check the import order of `absolute-imports.md`. Files from before the profile work don't put type-only imports last.
- Four packages are not used anywhere yet: `@shopify/flash-list`, `@shopify/react-native-skia`, `expo-notifications` and `expo-web-browser`. Skia is large. Removing them needs a new native build, so ask first.
- The backend can't say who has a gym, so the gym page only comes before the first answer. After that it opens from Check-in.
- With text at 200% on a small phone, the membership card slides over the clock when its page is scrolled.
- Jest doesn't run Reanimated's worklets. Calling a normal function inside one only crashes on a phone, so new animations must be tried there.
- Signing out while offline loses answers that were never saved, because none may stay on the phone.
- `app.config.ts` does not set `android.allowBackup: false`, which `security-auth.md` asks for. It needs a new native build.
- Android can empty a page that is removed while it is on screen, before its slide starts. So never use `router.replace` on a visible page: push the new one and remove the old one after the slide (`useRouteGuard`, `useLeaveAuthStep`).
- When an email link starts the app, the first page may still show a short gap on leaving. Not checked with a real cold start.
- On Android, the underline of "Skip for now" can disappear when the phone changes from light to dark while the screen is open.
- Expo config does not load until `@sentry/react-native` is installed or removed from `plugins`.
- Development builds show the logo twice, because Expo's dev launcher starts first. Release builds show it once.
- With pnpm, a release build started directly with `gradlew` or Android Studio can't find `babel-preset-expo`. Starting it with `npx expo run:android --variant release` avoids that. Not checked on EAS.
- The app icon is still Expo's default one.
- A release build can't reach an `http://` backend on Android, so it needs an `https://` address. Development builds can.
- `security-auth.md` still says to clear the password after every attempt. The user's designs keep it unless the backend refused what was typed.
- `react-native-expo.md` section 10 says Android resizes for the keyboard and needs no `behavior`. That is no longer true: `KeyboardAvoider` uses `padding` on both platforms.
- `EXPO_PUBLIC_SUPPORT_EMAIL` is not in `.env.example` yet, and the "Contact support" button is hidden until it is set.
- `primary` text on the `light` theme background has too little contrast (every link).
- "Open email app" opens a new message on Android, not the inbox. The inbox needs `expo-intent-launcher`.
- Jest loads Reanimated through mocks in `jest.env.js`, because its own resolver doesn't work with pnpm.
- Weights always use a decimal point, also where they are typed. A language with a decimal comma needs its own formatter.
- `.claude/rules/user-text.md` still says that the translation packages aren't installed.
- There is no `core/logger` yet, although `security-auth.md` wants all logging to go through it. Nothing logs so far.
- `ui-design-system.md` says to use one font family per weight and never `fontWeight`. That is outdated: the `expo-font` plugin gives Android one family with several weights.
- A changed font size or colour token only shows after `npx expo start --clear`.
- In development, `.env.local` wins over variables set in the terminal. To test with a fake backend, use `EXPO_NO_DOTENV=1` with `--no-dev`.
- Query focus is wired to `AppState`. Network online state is not wired (`expo-network` is not installed).
- ESLint must stay on version 9. `eslint-config-expo` 58 crashes on ESLint 10.

## Development log

### 2026-12-26 — fix(profile): findings of the review before the commit

- **Type:** fix, test
- **Summary:** Nine problems in the uncommitted profile work, each with a test that failed first.
- **Fixed:** Back on the health question saved the answer, which the backend records as consent · an answer refused behind the opening screen was never asked again · a refused target survived a new goal or weight · Back could jump to "Check your details" halfway through setup · nobody could sign out when the profile didn't load · a 429 held the opening screen for a minute · "Try again" could do nothing · Check-in led finished users through all questions again · a refused birth date outside of the wheel couldn't be corrected.
- **Areas:** `src/features/{profile,onboarding,gym,auth}/**`, `src/app/_layout.tsx`
- **Architecture impact:** The gym feature reads the profile, to know which page comes next.
- **Decisions & assumptions:** The problem page has a "Sign out" button, which the design doesn't show. Picks on the health question are lost when going back.
- **Verification:** format, lint, types and tests ✅ (656) · Android emulator: Back and "Continue" on health, signing out from the problem page, Check-in for a finished user ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None. `security-auth.md` now allows the unsaved answers in SecureStore (user), and a test keeps them under its 2 KB.

### 2026-12-26 — feat(home): no membership card on Home

- **Type:** feat
- **Summary:** Home no longer shows the membership card. The card now leaves with the plan page.
- **Areas:** `src/features/home/**`, `src/features/gym/components/{CardPage,CardPlace}.tsx`, `src/features/onboarding/components/PlanPage.tsx`
- **Architecture impact:** None.
- **Decisions & assumptions:** Removed by the user. Check-in only opens Home for a gym member, until checking in is designed.
- **Verification:** format, lint, types and tests ✅ (642) · Android emulator: Home, and the slide from the plan filmed ✅ · Check-in as a gym member, iOS and a real phone ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** The content of Home, and what Check-in does for members.

### 2026-12-26 — docs(rules): profile endpoint and Query cache

- **Type:** docs
- **Summary:** `security-auth.md` names `/me/profile`, and `ai-development.md` allows personal data in the Query cache, in memory only.
- **Areas:** `.claude/rules/{security-auth,ai-development}.md`
- **Architecture impact:** None. The rules now match the code.
- **Decisions & assumptions:** Approved by the user.
- **Verification:** `prettier --check` on the three files ✅
- **Release impact:** None.
- **Follow-ups:** None.

### 2026-12-26 — feat(profile): setup answers in the backend

- **Type:** feat, refactor, test
- **Summary:** The 13 answers are loaded from and saved to `dolphin-backend`. "Continue" never waits: a queue saves in the background, keeps unsaved answers on the phone, and asks a refused answer again. The app starts on Home, on the first open question or on the gym page.
- **Areas:** `src/features/profile/**` (new), `src/features/onboarding/**`, `src/features/auth/{navigation.ts,hooks,screens}`, `src/app/{_layout,index}.tsx`, `src/app/(app)/_layout.tsx`, `test/navigation.test.tsx`
- **Architecture impact:** Answer types and the order of the questions moved from `onboarding` to `profile`, or `auth → onboarding → gym → auth` would be a cycle. `ProfileAnswersProvider` is replaced by `ProfileProvider` at the root.
- **Decisions & assumptions:** Approved by the user: the sign-in button stays busy until the profile is there, a refused question opens at the next "Continue", unsaved answers don't block "Go to Home", the texts for 30 and 200 kg, "None picked" for empty health. Own choice: a refusal after setup opens its question from the tabs.
- **Fixed afterwards:** an email link that opens in a browser showed an error, because `ProfileProvider` couldn't be drawn on the server.
- **Verification:** format, lint, types and tests ✅ (642) · Android emulator with the current backend code, its own database and production JavaScript: whole setup, resume halfway, offline and back, killed with unsaved answers, retry from the background, goal back and forth, 30 kg, a change from another login, two users ✅ · a refused answer, 429 and a profile that doesn't load only in tests · afterwards the imports, the queue and the form hooks were tidied to follow the rules, checked with tests only · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only. Needs a backend with `/me/profile` and its migration: without it nobody gets past the opening screen.
- **Follow-ups:** The Profile page.

### 2026-12-26 — chore(deps): current Expo SDK 58 packages

- **Type:** build, fix, test
- **Summary:** Updated the 14 packages that Expo's doctor listed, such as `expo` 58.1.5, `expo-router` 58.1.2, `react-native` 0.88.2 and `react-native-screens` 4.31. The doctor has no complaints any more.
- **Areas:** `package.json`, `src/app/index.tsx`, `test/navigation.test.tsx`
- **Fixed:** With `expo-router` 58.1, a link to a page that is closed (such as `/join-gym` when signed out) stayed on the empty start route. The router loses a redirect in the first render after it removes a page, so `index.tsx` now waits until it is the open page.
- **Architecture impact:** None.
- **Decisions & assumptions:** `redirectTo` on the guards was tried and left out: it opens the page with the shortest file name.
- **Verification:** format, lint, types, tests (501) and `pnpm run doctor` (20 of 20) ✅ · Android emulator with a fake backend and production JavaScript: sign in, the gym page up to the approval, all questions, plan, Home, sign out, both slides filmed ✅ · a cold start with a link to a closed page only in tests · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** Native build required.
- **Follow-ups:** None.

### 2026-12-26 — feat(i18n): all texts in a catalog

- **Type:** feat, refactor
- **Summary:** Installed the translation packages and moved every text into `src/locales/en`. No wording changed: every old text was compared with the catalog. A missing key now fails the typecheck, and an unused one fails a test.
- **Areas:** `src/core/i18n`, `src/locales`, `src/shared/{hooks/useErrorText.ts,utils/format}`, `src/features/**`, `app.config.ts`, `jest.env.js`, `package.json` (tests run in UTC)
- **Architecture impact:** See "Texts" in the snapshot. Formatters take a locale and a time zone. `formatHeight` moved into the onboarding feature, because it needs `t()`.
- **Decisions & assumptions:** Sign in and sign up look and read the same, only their texts moved. No language setting and no unit setting until there is something to choose. English dates stay in the Indian order (8 January).
- **Verification:** format, lint, types and tests ✅ (496) · date tests in three more time zones ✅ · Android emulator with a fake backend and production JavaScript: sign in, the gym page, all questions, plan, Home ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** Native build required (`expo-localization`).
- **Follow-ups:** Other languages.

### 2026-12-26 — refactor(app): review against the rules, calmer animations

- **Type:** refactor, perf, test
- **Summary:** Checked the redesign against `.claude/rules`, removed what nothing uses, and made the animations slower and smoother.
- **Removed:** 59 `.gitkeep` files, 10 empty or unused barrels, unused exports, and leftovers of the old question pages in `FormInput` and `ScrollScreen`.
- **Animations:** All durations come from one scale (`motion`, with the new `gentle` 700 ms and `long` 1000 ms). Things that travel start softly now. The card is cheaper to draw, and the next question is built one frame after its answer starts to fly.
- **Late frames, Android emulator with real graphics, before → after:** sending 3.7 → 1.8 %, approval 3.2 → 0.5 %, 13 questions 5.2 → 2.4 %, plan and Home 4.3 → 2.9 %. One run each.
- **Architecture impact:** `useCardMotion` is split into `useCardPosition` and `useCelebration`. `useProfileSetup` holds the way through the questions, so the screen only draws.
- **Decisions & assumptions:** Slower than the times in the design brief (user). Drawing the floating card as one texture was tried and taken out: it made the spin slower.
- **Verification:** format, lint, types and tests ✅ (481) · unused-code check (knip, not installed in the project) ✅ · Android emulator ✅ · iOS and a real phone ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Texts through `t()`, once `i18next` may be installed.

### 2026-12-26 — feat(onboarding): details, plan and the card on Home

- **Type:** feat, refactor
- **Summary:** Last part of the redesign. After the questions comes a list of all answers, where each line opens its question. "See my plan" folds the answers into the membership card, and the card then stays with the user on the plan and on Home.
- **Areas:** `src/features/onboarding/**`, `src/features/gym/**`, `src/features/home/**`, `src/shared/hooks/useForgetEarlierPages.ts`, `src/features/auth/hooks/useLeaveAuthStep.ts` (uses that hook now, same behaviour)
- **Architecture impact:** `CardPage`, `CardPlace` and three card hooks are public in the gym feature. Texts of answers are in one file, `answerTexts.ts`.
- **Decisions & assumptions:** No calories and no QR code (user). Back on Home leaves the app, not back into the finished setup. A changed goal or weight asks for a new target when the old one no longer fits.
- **Verification:** format, lint, types and tests ✅ (468) · Android emulator with a fake backend and production JavaScript, filmed: the whole journey with and without a gym, editing, tabs, Check-in, Back, light, Reduce Motion, 360×640 with text at 200% ✅ · vibration, iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only, on top of the native build of part 1.
- **Follow-ups:** Calories, QR code, and the endpoints for joining and for the profile.

### 2026-12-26 — feat(onboarding): all 13 questions with their animations

- **Type:** feat, refactor
- **Summary:** Part 3 of the redesign. Eight new questions, and a new look for the five that existed. The membership card shrinks into the corner, questions slide, answers fly into the card, icons move, a line draws to the target weight, and plates drop onto the bar.
- **Areas:** `src/features/onboarding/**`, `src/features/gym/**`, `src/app/(app)/{_layout,profile-setup/[step]}.tsx`, `src/shared/{theme/motion.ts,components/{layout/SlideIn,ui/ProgressBar}.tsx}`, `src/core/{auth/session,storage/secure,haptics}`, `src/features/home/components/AppHeader.tsx`
- **Architecture impact:** The questions are one screen with one route, so the card, progress and button stay. Their addresses are the same. `ProfileAnswersProvider` holds the answers, not Zustand, because they are personal. Signing out also removes them.
- **Decisions & assumptions:** Minimum age 18 (user). Nothing is picked at first. The target must fit the goal. Weight only in kilograms. After the last question comes Home.
- **Verification:** format, lint, types and tests ✅ (460) · Android emulator with a fake backend and production JavaScript, filmed: all questions, dragging, typing, Back, restart, light, Reduce Motion, 360×640 with text at 200% (up to the training days) ✅ · vibration, iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only, on top of the native build of part 1.
- **Follow-ups:** "Check your details", the plan, and the card on Home. Endpoints for the profile.

### 2026-12-26 — feat(gym): membership card and joining a gym

- **Type:** feat
- **Summary:** Part 2 of the redesign. The codes are typed on a membership card that stays on screen, flies off when the request is sent, floats while waiting, and spins and gets stamped when the gym approves. With all errors, cancelling, haptics and Reduce Motion. "Skip for now" still opens the questions.
- **Areas:** `src/features/gym/**`, `src/core/haptics`, `src/shared/{theme/motion.ts,components/{layout/SlideIn,overlay/ConfirmSheet,ui/Button}.tsx}`, `src/app/(app)/_layout.tsx`, `src/features/auth/index.ts` (two more exports), `jest.env.js`
- **Architecture impact:** `MembershipCardProvider` lies around all signed-in pages and draws the one card. A page keeps a place free for it with `CardPage`. The next parts can move the same card.
- **Decisions & assumptions:** The codes live in that provider, not in React Hook Form, because the card is drawn outside of the page. "Sign out" moved to the top, because the keys need the bottom. All text stays plain English.
- **Verification:** format, lint, types and tests ✅ (438) · Android emulator with a fake backend and production JavaScript, filmed: every page, incomplete and wrong codes, no answer, a failed cancel, pasting, Back, 360×640 with text at 200%, light, Reduce Motion ✅ · the other errors (code already used, gym closed, too many attempts, offline, server) only in tests · vibration, iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only, on top of the native build of part 1.
- **Follow-ups:** The 13 questions with the small card. Join endpoints.

### 2026-12-26 — feat(home): new fonts, header and footer

- **Type:** feat
- **Summary:** Part 1 of the redesign in `docs/fitmyfeat-app`. Signed-in pages got the new fonts and larger buttons, and there is a header and a footer with tabs. The order of the pages is unchanged; only the last step now opens Home instead of the account page.
- **Areas:** `src/features/home/**`, `src/app/(app)/(tabs)/**`, `src/shared/{theme,components}/**`, `src/features/onboarding/**`, `app.config.ts`, `assets/fonts`
- **Architecture impact:** New `home` feature and `TypefaceContext`. The account page opens from the header.
- **Decisions & assumptions:** The user wants the existing flow kept, a minimum age of 18, no QR code, and calories later. "Hi there" until the name is saved. Check-in opens "Join your gym", because nobody can have a gym yet.
- **Verification:** format, lint, types and tests ✅ (415) · Android emulator with a fake backend and production JavaScript: whole flow in dark, Home and gym page in light, 360×640 with text at 200% ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** Native build required (fonts, haptics).
- **Follow-ups:** Part 2, the membership card.

### 2026-12-26 — fix(onboarding): typed height and ruler stay together

- **Type:** fix, test
- **Summary:** The user reported that the ruler didn't follow the typed height. Tested every way of typing on an emulator and fixed what was found.
- **Fixed:** keys were ignored when the number was already active, such as after Android's Back · a glide that was still going could replace the typed number · the ruler ignored numbers outside its range, and now goes to the nearest end · Android's `selectTextOnFocus` made the second digit replace the first · dragging with the keyboard open moved the ruler under the finger · the error came and went while typing · cm / ft changed without a fade.
- **Also fixed, for every screen:** `Fold` could measure itself forever because of pixel rounding, which redrew the page about 20 times a second.
- **Areas:** `src/features/onboarding/**`, `src/shared/components/layout/Fold.tsx`
- **Architecture impact:** `useSnapScroll` has `isLed`, for a value that is typed.
- **Decisions & assumptions:** The ruler waits while a number is half typed (1, 18, 180). After the feet, the cursor goes on to the inches.
- **Verification:** format, lint, types and tests ✅ (401) · Android emulator with a fake backend, with the on-screen keyboard: all cases above ✅ · the ruler following a typed number: 1 late frame in 42 · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Check typing on iOS.

### 2026-12-26 — feat(onboarding): height step of profile setup

- **Type:** feat, refactor
- **Summary:** Built the user's "How tall are you?" design, UI only: a ruler, a number that can be typed, and a cm / ft switch. No new package.
- **Areas:** `src/features/onboarding/**`, `src/shared/utils/format/units.ts`, `src/shared/theme/typography.ts`, `src/app/(app)/profile-setup/height.tsx`
- **Architecture impact:** `useWheel` is now `useSnapScroll`, shared by the date wheels and the new `Ruler`. `BigNumberInput` and `UnitSwitch` are ready for the weight steps. New text size `hero`.
- **Decisions & assumptions:** 120 to 220 cm, from the design. Starts at 172 cm, as in the design. The height is always kept in centimetres; the switch only changes how it is shown, and isn't remembered. The error text has no design.
- **Verification:** format, lint, types and tests ✅ (364) · Android emulator with a fake backend, light and dark: ruler, typing, error, feet, 360×640 with text at 200%, date wheels again ✅ · 102 frames of a moving ruler, 2 of them one step late · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Remember the unit once the weight steps exist. Saving the answers.

### 2026-12-26 — feat(onboarding): sex step of profile setup

- **Type:** feat
- **Summary:** Built the user's "What's your sex?" design, UI only, with the cards of the goal step.
- **Areas:** `src/features/onboarding/**`, `src/app/(app)/profile-setup/sex.tsx`
- **Architecture impact:** None. The icon of `OptionCard` is optional.
- **Decisions & assumptions:** No answer is picked at first. The error text has no design.
- **Verification:** format, lint, types and tests ✅ (339) · Android emulator with a fake backend, light and dark ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Saving the answers.

### 2026-12-26 — fix(app): review against the project rules

- **Type:** fix, refactor, test
- **Summary:** Read all app code against `.claude/rules` and fixed what was found.
- **Fixed:** a double tap opened the same page twice · on a small phone with large text, the error of a setup step was out of view, so "Continue" seemed dead · banners and errors popped in or vanished instead of folding · the dead-link step changed without a fade · the icon of a goal changed colour at once while the card faded · screen readers ignored the role of a banner.
- **Areas:** `src/shared/components/**`, `src/features/{auth,gym,onboarding}/**`, `src/app/**`, `src/providers/ThemeProvider.tsx`
- **Architecture impact:** New `BannerSlot`. `FormError` folds by itself. `Fold` keeps its content until it has closed. The wheel is split into `useWheel`, `Wheel` and `WheelBand`. Buttons open pages with `router.navigate`, not `push`.
- **Decisions & assumptions:** The rule to use `router.replace` after signing in is not followed, because it blanks the page on Android (see tech debt).
- **Verification:** format, lint, types and tests ✅ (334) · Android emulator with a fake backend: double tap, hidden error, folding, dead link, wheel ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** `allowBackup`, translations and the empty `.gitkeep` files (see tech debt).

### 2026-12-26 — feat(onboarding): birth date step of profile setup

- **Type:** feat
- **Summary:** Built the user's "When were you born?" design, UI only. "Continue" on the goal step opens it. Three wheels, made with Reanimated, so no new package.
- **Areas:** `src/features/onboarding/**`, `src/app/(app)/profile-setup/birth-date.tsx`, `test/navigation.test.tsx`
- **Architecture impact:** None. `Wheel` can be used again for other steps, such as height and weight.
- **Decisions & assumptions:** The wheels start on 14 March 1998, as in the design. Years go back 120 years. A future date is refused (that text has no design). There is no minimum age. A day that the month doesn't have turns back to the last one.
- **Verification:** format, lint, types and tests ✅ (320) · Android emulator with a fake backend, light and dark: flick, stop, 31 February, future date, "Continue" while turning, Back, 360×640 with text at 200% ✅ · 170 frames of a turning wheel, none skipped ✅ · iOS, a real phone and a screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Minimum age, the next steps, and saving the answers.

### 2026-12-25 — feat(onboarding): goal step of profile setup

- **Type:** feat
- **Summary:** Built the user's "What's your main goal?" design, UI only. "Continue" on the name step opens it.
- **Areas:** `src/features/onboarding/**`, `src/app/(app)/profile-setup/goal.tsx`, `src/shared/components/ui/ProgressBar.tsx`
- **Architecture impact:** None. `SetupHeader` and `OptionCard` are ready for the next steps.
- **Decisions & assumptions:** No goal is picked at first. 13 steps in total, measured from the bars in both designs. Going back keeps the name, but the goal has to be picked again.
- **Verification:** format, lint, types and tests ✅ (300) · Android emulator with a fake backend, light and dark: error, picking, both page changes ✅ · iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** The next steps, their number, and saving the answers.

### 2026-12-25 — feat(onboarding): name step of profile setup

- **Type:** feat
- **Summary:** Built the user's "What's your name?" design, UI only. "Skip for now" opens it, and "Continue" goes to the account page until the next step exists.
- **Areas:** `src/features/onboarding/**`, `src/app/(app)/profile-setup/name.tsx`, `src/shared/components/{ui/ProgressBar,layout/ScrollScreen}.tsx`, `src/features/gym/screens/JoinGymScreen.tsx`
- **Architecture impact:** `ScrollScreen` takes an `action`, a button that stays at the bottom and above the keyboard.
- **Decisions & assumptions:** "Filled in from your gym's record" shows only when there is such a name. The error texts have no design.
- **Verification:** format, lint, types and tests ✅ (296) · Android emulator with a fake backend, dark: empty, error, keyboard, both page changes ✅ · light theme and iOS ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** The next steps and their number, and saving the name.

### 2026-12-25 — fix(app): smooth page changes

- **Type:** fix, feat
- **Summary:** Filmed every transition frame by frame and removed the flicker. Pages now slide as solid sheets, steps inside a screen fade, and the logo and error messages fold open instead of jumping.
- **Fixed:** blank page when signing in or out · overlapping text during page changes on Android · logo popping with the keyboard · email vanishing while signing out · form waking up just before it closes · grey square around a focused button · loader cutting in on Retry.
- **Areas:** `src/app/**/_layout.tsx`, `src/features/auth/{hooks,screens,components}/**`, `src/features/gym/**`, `src/shared/{components,hooks,constants}/**`
- **Architecture impact:** `useRouteGuard` decides which route groups are open. New shared `Fold`, `HideWithKeyboard`, `StepTransition` and `useFocusRing`.
- **Decisions & assumptions:** Back on the account page returns to "Join your gym" after "Skip for now". Gym code errors show only after "Send request".
- **Verification:** format, lint, types and tests ✅ (290) · Android emulator with a fake backend and production JavaScript, light and dark: 0 blank pages in 15 sign in, skip and sign out transitions ✅ · iOS, a real phone and a release build ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Check on iOS and on a real phone.

### 2026-12-25 — feat(gym): join your gym screen, UI only

- **Type:** feat, refactor
- **Summary:** Built the user's "Join your gym" design. "Skip for now" opens the account page and "Sign out" works. "Send request" only checks the codes, because the backend isn't ready.
- **Areas:** `src/features/gym/**`, `src/app/{index,(app)/join-gym}.tsx`, `src/shared/components/{layout,ui/Button}`, `src/features/auth/**` (imports), `test/navigation.test.tsx`
- **Architecture impact:** New `gym` feature. `AuthScreen` and `PageTitle` moved from `auth` to `shared/components/layout` (`AuthScreen` is now `ScrollScreen`), because a second feature uses them. `Button` has a `link` variant.
- **Decisions & assumptions:** The fields start empty. "MEM-" is optional when typing. The error texts have no design.
- **Verification:** format, lint, types and tests ✅ (287) · Android emulator with a fake session: light, dark, errors, typing ✅ · on-screen keyboard, iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Join endpoint. Then open the screen only for someone without a gym, because now it also comes back after "Skip for now" on the next start.

### 2026-12-25 — fix(auth): check every backend reply

- **Type:** fix, test
- **Summary:** Turned the backend's documented replies (captured by the user from a running API) into tests, and fixed the three cases that were not handled well.
- **Fixed:** a refused request that says nothing about the link was shown as "This link no longer works" · an app version over 32 characters blocked every sign-in · signing out of a session that had already ended showed "You've been signed out".
- **Areas:** `src/features/auth/{services,hooks,constants,schemas,__tests__}/**`, `src/core/auth/session.ts`
- **Architecture impact:** `signOut` takes the backend request, so `core/auth` knows that the user is leaving.
- **Decisions & assumptions:** `GET /health` is not used by the app.
- **Verification:** format, lint, types and tests ✅ (262) · replies replayed in tests, not sent to a running backend ⚠️ · device ⚠️ not run for this change
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-25 — feat(auth): loader on the opening screen

- **Type:** feat
- **Summary:** Every start now shows the logo with a loader (design B1), always dark, which fades out over the first screen. Before, it only showed while a stored login was checked, and in the phone's theme.
- **Areas:** `src/app/_layout.tsx`, `src/features/auth/screens/{OpeningScreen,LaunchProblemScreen}.tsx`, `src/features/auth/components/Logo.tsx`
- **Architecture impact:** `LaunchScreen` is split into `OpeningScreen` (on top of the app) and `LaunchProblemScreen` (offline, server error).
- **Decisions & assumptions:** The loader stays at least 0.8 s (`MIN_OPENING_MS`), because a signed-out start is otherwise too fast to show it.
- **Verification:** format, lint, types and tests ✅ (209) · release build on the Android emulator, recorded signed out, light and dark ✅ · with a stored login, and iOS ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-25 — fix(app): smooth start

- **Type:** fix
- **Summary:** The splash screen now stays until the first real screen is there and fades into it. The background behind the app is dark instead of white.
- **Areas:** `src/app/_layout.tsx`, `src/providers/AppProviders.tsx`, `src/features/auth/screens/LaunchScreen.tsx`, `app.config.ts`, `test/navigation.test.tsx`
- **Architecture impact:** None. The router now uses the app's theme colours.
- **Decisions & assumptions:** Switching between signed out and signed in has no slide animation. The launch screen ignores the safe area, so its logo sits where the splash screen had it.
- **Verification:** format, lint, types and tests ✅ (208) · release build on the Android emulator, recorded before and after, light and dark ✅ · launch with a stored login and iOS ⚠️ not run
- **Release impact:** Native build required (`backgroundColor`).
- **Follow-ups:** App icon.

### 2026-12-25 — refactor(auth): full review, bug fixes and less duplication

- **Type:** fix, refactor
- **Summary:** Reviewed every source file and compared all endpoints with `openapi/v1.json`. Fixed the bugs below and moved what the four forms repeated into shared pieces.
- **Fixed:** a late "session revoked" reply could sign out the next user · launch could hang when the secure store failed halfway · `EMAIL_NOT_VERIFIED` from `/auth/session` showed a server error instead of signing out · valid emails such as `a&b@…` and `maya@münchen.de` were refused · email links were ignored while signed in · a refused device field was shown as a wrong password · a mistake in building a request was reported as "offline" · field errors were not read out on iOS.
- **Added:** the app checks its login when it comes back to the front, and tries again by itself after an offline launch · queries wait for `Retry-After` · an Android emulator reaches the backend without `adb reverse`.
- **Removed:** `useSession`, `useRefreshTokens` and their fetchers and schemas, because `core/auth` does that work and a second refresh would end the session · the unused `hint` option of `FormInput` and `className` of `Banner` · `splash-icon.png`.
- **Areas:** `src/core/**`, `src/features/auth/**`, `src/shared/{hooks,components}/**`, `src/app/{_layout,(links)/*}.tsx`, `test/navigation.test.tsx`
- **Architecture impact:** `/verify-email` and `/reset-password` moved to a `(links)` route group without a guard. Their URLs did not change.
- **Verification:** format, lint, types and tests ✅ (206) · Android emulator with a fake backend: sign in, reset request, link while signed in, session ended elsewhere, sign out ✅ · real backend, iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** `useLogoutAll` has no button yet.

### 2026-12-25 — fix(auth): offline, server error, keyboard and small phones

- **Type:** fix, feat
- **Summary:** Built the user's edge cases, F1 to F7. Fixed the keyboard covering the main button on Android, where the page couldn't be scrolled to it either.
- **Areas:** `src/features/auth/**`, `src/shared/components/{layout/KeyboardAvoider,feedback/Banner}.tsx`, `src/shared/hooks/useKeyboardVisible.ts`
- **Architecture impact:** `KeyboardAvoider` now works on Android, for every screen that uses it. `AuthScreen` takes a `footer` and hides it while the keyboard is open.
- **Decisions & assumptions:** Offline and server errors keep everything typed on all four forms, not only the two in the designs. A timeout counts as a server error. Very small screens (360×640) scroll to the button, so the title and a message above the form can be out of view.
- **Verification:** format, lint, types and tests ✅ (184) · Android emulator with a fake backend: F1 to F7, 360×740, 360×640 with the keyboard, text at 200% ✅ · real backend, iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Check the keyboard on iOS.

### 2026-12-25 — feat(auth): password reset

- **Type:** feat
- **Summary:** Built the user's reset designs, D1 to D4: ask for a link, check your email, choose a new password, dead link, and password updated.
- **Areas:** `src/features/auth/**`, `src/app/(auth)/reset-password.tsx`, `src/core/auth/session.ts`, `src/shared/components/{ui/IconButton,form/FormInput}.tsx`
- **Architecture impact:** The signed-out session carries the typed email between the forms, in memory only. `CheckEmail` and `DeadLink` serve both kinds of link.
- **Decisions & assumptions:** The new password starts visible, as in the designs. After a lost reply, "already used" says the password may already be saved, because the backend rejects a second try. That text has no design. The new invalid-email wording is used on every form. Offline clears the new password; too many attempts keeps it.
- **Verification:** format, lint, types and tests ✅ (178) · Android emulator with a fake backend: every state ✅ · real backend, iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Make email links open the app.

### 2026-12-25 — feat(auth): every sign-in state, splash screen

- **Type:** feat
- **Summary:** Matched sign in to the user's designs B3a to C1g: session expired and ended, wrong login, unverified, suspended, deleted, and both lockouts. The splash screen now uses the logo on the dark background.
- **Areas:** `src/core/{auth,config,storage}/**`, `src/features/auth/**`, `src/shared/components/feedback/Banner.tsx`, `app.config.ts`
- **Architecture impact:** The signed-out session holds the last email, so the form can fill it in.
- **Decisions & assumptions:** The user chose to keep the password after "Too many attempts", to make the support address a setting, and to change the splash screen. The last email is kept in SecureStore until sign-out.
- **Verification:** format, lint, types and tests ✅ (163) · Android emulator with a fake backend: every state ✅ · splash config generated in a throwaway copy ✅, not seen on a device ⚠️ · real backend, iOS and screen reader ⚠️ not run
- **Release impact:** Native build required (splash). New optional env var.
- **Follow-ups:** Set the support email. Screens for the reset link.

### 2026-12-25 — feat(auth): sessions, launch and sign in

- **Type:** feat
- **Summary:** Built the user's designs for launch, sign in and the verification results. The app now keeps the user signed in: it stores the refresh token, checks it on launch and guards the routes.
- **Areas:** `src/core/{auth,api}/**`, `src/features/auth/**`, `src/app/**`, `src/shared/components/**`, `assets/images/logo.png`, `test/navigation.test.tsx`, `jest.{config,env}.js`
- **Architecture impact:** `core/auth` is back. The token and refresh code is the user's own from commit `7b4da38`; the session manager is new. `isPublic` requests send no token.
- **Decisions & assumptions:** Offline on launch shows the designed page, not the read-only mode in `security-auth.md`. A timeout counts as a server problem. Signed-in users land on a basic account page, because there is no home yet. The logo is copied from the `fitmyfeat` website.
- **Verification:** format, lint, types and tests ✅ (159) · Android emulator with a fake backend: launch, offline, server error, revoked, sign in and its errors, sign out, reset request, verify results ✅ · link that starts the app: router test ✅, device ⚠️ · real backend, iOS and screen reader ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Replace the splash screen (native build). Make email links open the app. Screens for the reset link. Move the text into `t()`.

### 2026-12-25 — feat(auth): sign-up states and email verification

- **Type:** feat, fix
- **Summary:** Fixed the button's loading state and built the user's designs for the locked form, rate limit, "Check your email", new link sent, too many links, and verifying. Added the screens that follow verifying.
- **Areas:** `src/features/auth/**`, `src/app/(auth)/verify-email.tsx`, `src/shared/components/{ui,feedback,form}/**`, `src/core/{api,errors}/**`, `jest.config.js`
- **Architecture impact:** `AppError` now has `retryAfterSec`, from the `Retry-After` header. New shared `Banner` and `Spinner`; `Button` has variants.
- **Decisions & assumptions:** After verifying, the screens and error texts follow `dolphin-backend/docs/design/auth-screens`. "We couldn't verify your email" and "This account was deleted" have no design. The password is cleared after a failed attempt, as `security-auth.md` requires, although the design shows it kept. The email stays out of navigation params.
- **Verification:** format, lint, types and tests ✅ (111) · Android emulator with a fake backend: every state, dark; main states, light ✅ · real backend, iOS, screen reader and large text ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Make email links open the app. Build the login screen. Move the text into `t()`.

### 2026-12-25 — feat(auth): create account page, new design

- **Type:** feat, fix
- **Summary:** Built `/register` from the user's new design, starting from the earlier version in `dolphin-register-backup`. It calls `useRegister`, then asks the user to check their email. Fixed NativeWind using 14px per rem on phones, which made all spacing 12.5% too small.
- **Areas:** `src/app/{index,(auth)/register}.tsx`, `src/features/auth/**`, `src/shared/components/{ui/Button,form/FormInput}.tsx`, `metro.config.js`
- **Architecture impact:** None.
- **Decisions & assumptions:** The app opens on `/register` again, because `/login` is blank. The "Check your email" text and the error texts are not in the design. Button text is now 14px, and fields are 48 high. Text is plain English until `i18next` is installed.
- **Verification:** format, lint, types and tests ✅ (77) · Android emulator: layout, field errors, typing, show password, Sign in link ✅ · real registration, iOS and screen reader ⚠️ not run
- **Release impact:** JS only. Restart Metro to pick up `metro.config.js`.
- **Follow-ups:** Build the login screen. Move the text into `t()`.

### 2026-12-25 — docs(rules): skeleton loading rule

- **Type:** docs
- **Summary:** Added `.claude/rules/skeleton-loading.md`, the user's shimmer rules fitted to this project's folders, themes and TanStack Query. No component is built yet.
- **Areas:** `.claude/rules/{skeleton-loading,ui-design-system,api-data,ai-development}.md`, `docs/rules-later/animation-performance.md`
- **Architecture impact:** None.
- **Decisions & assumptions:** Next-page loading uses skeleton rows, not a `Loader`. The indicator delay is 250 ms, not 300. The `midnight` and `crimson` skeleton colours were chosen to match the pattern in `neon`.
- **Verification:** Retry, state fields and gradient support checked against the installed packages ✅ · `pnpm run check` not run, because only Markdown changed
- **Release impact:** None.
- **Follow-ups:** Build `Skeleton` with the first screen that loads data. Offline states need `expo-network`.

### 2026-12-24 — refactor(auth): remove the register screen

- **Type:** refactor
- **Summary:** Deleted the register route, screen, form, error mapping, form schema and screen test, at the user's request. The app now opens on `/login`.
- **Areas:** `src/app/index.tsx`, `src/app/(auth)/register.tsx`, `src/features/auth/**`
- **Architecture impact:** None.
- **Decisions & assumptions:** The auth fetchers and hooks, and the shared form components, stay for the next auth screen.
- **Verification:** format, lint, types and tests ✅ (68, after removing the 9 register screen tests) · Android emulator: app starts without errors ✅ · iOS ⚠️ not run
- **Release impact:** JS only. `/register` links no longer open a screen.
- **Follow-ups:** Build the login screen.

### 2026-12-24 — refactor(app): open on the register screen

- **Type:** refactor
- **Summary:** Removed the empty Home and Workouts screens and the tab bar. The app now opens on `/register`.
- **Areas:** `src/app/index.tsx`, `src/app/(app)/**` (deleted), `src/features/workouts/**`
- **Architecture impact:** The `(app)` route group is gone until there is a signed-in screen to put in it.
- **Decisions & assumptions:** The `workouts` feature folder stays with an empty barrel, like the other planned features.
- **Verification:** format, lint, types and tests ✅ (77) · Android emulator: cold start opens Register, Back leaves the app ✅ · no automated test for the redirect ⚠️ · iOS ⚠️ not run
- **Release impact:** JS only. `/workouts` links no longer open a screen.
- **Follow-ups:** Build the login screen. Add `(app)` back with an auth guard when sessions exist.

### 2026-12-24 — build: Android package and iOS bundle ID

- **Type:** build
- **Summary:** Set `com.fitmyfeat.app` as `android.package` and `ios.bundleIdentifier`. Expo could not open or build the app without them.
- **Areas:** `app.config.ts`
- **Architecture impact:** None.
- **Decisions & assumptions:** One ID for every environment for now. The `.dev` and `.staging` IDs wait until release builds are set up. The ID is permanent once the app is published.
- **Verification:** `pnpm run check` ✅ (77 tests) · `expo config` shows both IDs ✅ · Android development build runs on the emulator ✅ · iOS ⚠️ not run
- **Release impact:** Native build required.
- **Follow-ups:** `expo run:android` rewrites the `android` and `ios` scripts in `package.json` when it creates the native folder.

### 2026-12-24 — feat(auth): create account page

- **Type:** feat
- **Summary:** Built `/register` from the user's design. It checks the fields, calls `POST /auth/register`, and then asks the user to check their email.
- **Areas:** `src/features/auth/{screens,components,schemas,services,__tests__}/**`, `src/features/auth/constants.ts`, `src/shared/components/{ui/Button,layout/KeyboardAvoider,form/*}.tsx`, `jest.config.js`
- **Architecture impact:** First shared form pieces: `FormInput`, `FormError`, `Button`, `KeyboardAvoider`.
- **Decisions & assumptions:** Side padding is 24 to match the design, not the usual 16. The "Check your email" text after success was not in the design. The form shows connection errors above the button, because there is no toast yet. Jest maps `lucide-react-native` to its CommonJS build.
- **Verification:** format, lint, types and tests ✅ (77) · Chrome at 393×852 with a fake backend, dark and light ✅ · iPhone, Android, screen reader and real backend ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Install `i18next` and move the text into `t()`. The email link does not open the app yet.

### 2026-12-24 — feat(auth): fetchers and hooks

- **Type:** feat
- **Summary:** Added a fetcher and a hook for each of the ten auth endpoints, with Zod schemas for the requests and replies.
- **Areas:** `src/features/auth/{fetchers,hooks,schemas,__tests__}/**`, `src/features/auth/constants.ts`
- **Architecture impact:** None.
- **Decisions & assumptions:** Hooks don't store tokens. Invalid input fails as `VALIDATION` with `fieldErrors`, before any request. Logout clears the Query cache even when the request fails. Mutations that carry passwords or tokens are dropped from the Query cache at once. `GET /health` is left out, because its reply has no `success`/`data` wrapper and `apiClient` rejects it.
- **Verification:** `pnpm run check` ✅ (68 tests) · fields compared with `dolphin-backend/openapi/v1.json` ✅ · real backend and device ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** `useSession`, `useLogout` and `useLogoutAll` return 401 until `apiClient` sends an access token. `core` can't import `refreshTokens` from this feature, so decide where refresh lives.

### 2026-12-24 — refactor(auth): remove token and refresh code

- **Type:** refactor
- **Summary:** Removed token storage and token refresh, because the user will rewrite them. `apiClient` now sends requests without a login token.
- **Areas:** `src/core/auth/**` (deleted), `src/core/api/client.ts`, `src/core/api/__tests__/client.test.ts`
- **Architecture impact:** `src/core/auth` no longer exists. The `isPublic` request option is gone.
- **Decisions & assumptions:** Kept `secureStorage`, `serverClock.ts` and the `accessToken` option in `http.ts` for the rewrite. The old code is in commit `7b4da38`.
- **Verification:** `pnpm run check` ✅ (48 tests) · real backend and device ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** Rewrite token handling, then update the rules.

### 2026-12-24 — refactor: fetchers and hooks folders in features

- **Type:** refactor, docs
- **Summary:** Each feature now uses `fetchers/` (URLs, requests, query keys) and `hooks/` (one hook per file) instead of `api/`. Components call hooks only.
- **Areas:** `src/features/*/fetchers/`, `eslint.config.js`, `architecture.md`, `api-data.md` and rules that named the old files
- **Architecture impact:** component → hook → fetcher → `apiClient`, enforced by lint.
- **Decisions & assumptions:** Fetchers take typed arguments, not `queryKey`. Hooks return the full query result.
- **Verification:** `pnpm run check` ✅ · deliberate violations caught ✅
- **Release impact:** JS only.
- **Follow-ups:** None. No feature has a fetcher yet; login will be the first.

### 2026-12-24 — refactor(api): replace Axios with fetch

- **Type:** refactor, fix
- **Summary:** `apiClient` now uses the built-in `fetch`, and `axios` is removed. Its public methods are unchanged. Fixed the TanStack Query retry rule, which looked for Axios errors and so would have retried 403 and 404 replies.
- **Areas:** `src/core/{api,auth,errors,query}/**`, `package.json`, `.claude/rules/**`
- **Architecture impact:** No interceptors. `http.ts` sends one request, `client.ts` adds login handling.
- **Decisions & assumptions:** The user chose fetch over Axios. Upload progress isn't available with fetch.
- **Verification:** `pnpm run check` ✅ · real backend, device and real file upload ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-24 — feat(api): typed request methods on the API client

- **Type:** feat, fix
- **Summary:** `apiClient` now has typed `get`, `post`, `put`, `patch` and `delete` that check the response with a Zod schema. Fixed file uploads being sent as JSON, and empty 204 replies being treated as errors.
- **Areas:** `src/core/api/**`, `src/core/auth/{tokens,refresh}.ts`, `api-data.md`, `coding-standards.md`
- **Architecture impact:** Features pass a `schema` and get data back, not an Axios response. Server time is tracked in `serverClock.ts`.
- **Decisions & assumptions:** Toasts and redirects stay out of the client; screens handle them.
- **Verification:** `pnpm run check` ✅ · real backend, device and real file upload ⚠️ not run
- **Release impact:** JS only.
- **Follow-ups:** None.

### 2026-12-24 — chore: enforce and shorten the AI rules

- **Type:** chore, docs
- **Summary:** Set up ESLint and Prettier with one `pnpm run check` command. Moved rules for work that hasn't started to `docs/rules-later/`, added short everyday rules, and made the git rules fit one developer.
- **Areas:** `.claude/rules/**`, `docs/rules-later/**`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `package.json`, formatting across `src/**`
- **Architecture impact:** Layer and feature import rules are now enforced by lint.
- **Decisions & assumptions:** ESLint went from 10 to 9, because Expo's config crashes on 10. New dev packages: `eslint-config-expo`, `eslint-config-prettier`, `prettier-plugin-tailwindcss`.
- **Verification:** `pnpm run check` ✅ · deliberate violations caught ✅ · device ⚠️ not run
- **Release impact:** JS only. No new env var.
- **Follow-ups:** Remove the 73 empty `.gitkeep` files.

### 2026-12-24 — build: name the app FitMyFeat

- **Type:** build
- **Summary:** Changed the app name to `FitMyFeat`, and the slug and link scheme from `dolphin` to `fitmyfeat`. Added `CLAUDE.md`, which imports `AGENTS.md` so Claude Code loads it.
- **Areas:** `app.config.ts`, `CLAUDE.md`
- **Architecture impact:** None.
- **Decisions & assumptions:** The user chose the name. The project folder keeps its name.
- **Verification:** `expo config` ✅ · typecheck ✅ · device ⚠️ not run
- **Release impact:** Native build required (name and scheme).
- **Follow-ups:** The bundle ID and Android package are not set yet.

### 2026-12-24 — docs: second rules audit, fix failed token save

- **Type:** docs, fix
- **Summary:** Updated rules that no longer matched the code or the user's decisions (phones only, several languages, email links open the app, personal vs gym timezone). A refreshed token that can't be stored now ends the session.
- **Areas:** `.claude/rules/**`, `src/core/auth/refresh.ts`, `src/core/api/__tests__/client.test.ts`
- **Architecture impact:** None.
- **Decisions & assumptions:** Web config from the template was left in place.
- **Verification:** typecheck ✅ · jest ✅ (42) · rule references checked by script ✅ · real backend and device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-24 — docs: state management rule

- **Type:** docs
- **Summary:** Added `.claude/rules/state-management.md`: what is global (Zustand), what is local, and how to avoid prop drilling. `architecture.md` no longer tells feature components to always prefer props.
- **Areas:** `.claude/rules/state-management.md`, `architecture.md`, `api-data.md`, `ai-development.md`
- **Architecture impact:** Feature components may read query hooks or stores directly when it avoids drilling. Shared components stay props-only.
- **Decisions & assumptions:** State is local by default.
- **Verification:** Not a code change. Tests not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-24 — feat(auth): backend connection, errors and token storage

- **Type:** feat
- **Summary:** Added the API client for `dolphin-backend`, normalized errors, and token storage with one shared refresh. No screens use it yet.
- **Areas:** `src/core/{config,errors,storage,auth,api}/**`, `.env.example`, `jest.env.js`, `jest.config.js`, `tsconfig.json`
- **Architecture impact:** New `src/core/auth`. Features call `apiClient`, which attaches the token, refreshes it, unwraps `data` and rejects with `AppError`.
- **Decisions & assumptions:** Phones only, no web. In development `localhost` becomes the Metro host's address. The refresh timeout is 4 s, to stay inside the backend's 10 s window for a repeated refresh token.
- **Verification:** typecheck ✅ · jest ✅ (41, fake network) · lint ⚠️ no config · real backend ⚠️ not run · device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. New env vars: `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_API_URL`.
- **Follow-ups:** Session manager and route guard, then the login and register screens. Email links must open the app. Several languages are planned.

### 2026-12-24 — docs: align AI rules with the real backends

- **Type:** docs
- **Summary:** Corrected the rules against `dolphin-backend` (login API) and `fitmyfeat-backend` (money, roles), and removed contradictions between rules.
- **Areas:** `.claude/rules/**`, `.gitignore`
- **Architecture impact:** Rules only. `errorMessages.ts` and `applyServerErrors.ts` are now planned in `src/core/errors/`, because `shared/` can't import `core/`. Personal data and gym data get separate SQLite files.
- **Decisions & assumptions:** Money is rupees with at most 2 decimals (confirmed by the user). Gym features are future goals and must not be built unprompted. The two backends get connected later. An owner has one gym.
- **Verification:** The changed Zod, money and ESLint snippets were run in a scratch folder ✅ · section references checked ✅ · the submit-handler sample was not run ⚠️ · backends read, not run ⚠️ · typecheck not run (no code change)
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Decide where the verify-email and reset-password links open. `dolphin-backend` needs an account-deletion endpoint before store release. PR approval rules in `git-deploy.md` assume a team.

### 2026-12-24 — docs: push notifications rule

- **Type:** docs
- **Summary:** Added `.claude/rules/push-notifications.md` for the whole push flow. It covers asking for permission in context (never on first launch), Android channels at startup, registering and refreshing the token, the foreground handler, payload validation and the tenant check, one root observer for cold and warm taps, and cleanup on logout. It loads for `src/core/notifications/**`, `src/features/notifications/**`, `src/features/auth/**`, the root layout, `src/providers/**` and `app.config.ts`.
- **Areas:** `.claude/rules/push-notifications.md`, `.claude/rules/ai-development.md` (rule map row and section 9 checklist item)
- **Architecture impact:** None yet. Plans `core/notifications` (channels, handler, permissions, token, payload) and `features/notifications` hooks and screens. Both modules are still `export {}`.
- **Decisions & assumptions:** No silent or background pushes. The token record is per install and per user, not per tenant. Logout removes the server record before revoking the session, and never calls `unregisterForNotificationsAsync()`.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** ADR on Expo push token vs native device token. Add the `expo-notifications` plugin and `extra.eas.projectId` to `app.config.ts` (native build). Create `assets/images/notification-icon.png`. Confirm the `/me/devices` contract with the backend.

### 2026-12-24 — docs: forms rule

- **Type:** docs
- **Summary:** Added `.claude/rules/forms.md` as the one place for form rules. It covers Zod schemas as the source of form types, error messages as i18n keys, where errors appear, submit and disabled states, double-submit prevention with a reused idempotency key, keyboard chaining and scroll-to-error, and mapping server `fieldErrors` with `applyServerErrors`. It loads for `src/**/*.tsx`, schema files and `src/shared/components/form/**`.
- **Areas:** `.claude/rules/forms.md`, `.claude/rules/ui-design-system.md` (section 12 Zod-message wording), `.claude/rules/ai-development.md` (rule map row and section 9 Forms item)
- **Architecture impact:** None yet. Plans `src/shared/components/form/` (`FormField`, `FormInput`, `FormSelect`, `FormErrorSummary`) and `src/shared/utils/form/applyServerErrors.ts`. None of these exist yet.
- **Decisions & assumptions:** We show our own translated schema messages, never Zod's defaults. This settles the conflict between the two lines in `ui-design-system.md`. The submit button stays enabled when the form is invalid.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Build the `shared/components/form` primitives and `KeyboardAvoider` before the first real form. Propose `expo-crypto` before the first idempotent form, and `react-native-keyboard-controller` before the first long form.

### 2026-12-24 — docs: app store and privacy compliance rule

- **Type:** docs
- **Summary:** Added `.claude/rules/app-store-compliance.md`. It covers in-app and web account deletion, a single data inventory that feeds the privacy manifest, App Privacy and Data safety, asking for permissions in context, when payments must use IAP / Play Billing, HealthKit / Health Connect, and App Review readiness. It loads for `app.config.ts`, `eas.json`, `package.json`, the account, payment and health features, and `docs/privacy/**`.
- **Areas:** `.claude/rules/app-store-compliance.md`, `.claude/rules/ai-development.md` (rule map row and section 9 checklist item), `.claude/rules/git-deploy.md` (PR template privacy line and release checklist)
- **Architecture impact:** None yet. Plans `docs/privacy/data-inventory.md`, a `profile/delete-account` route and an ADR in `docs/adr/` for the owner plan. None of these exist yet.
- **Decisions & assumptions:** Gym memberships and other real-world services use external payment. The owner SaaS plan needs an ADR before `subscription` shows any price. The rule's Sentry line was corrected: Sentry is in neither `package.json` nor `app.config.ts`.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Create `docs/privacy/data-inventory.md` before the first collected field ships. Write the owner-plan payment ADR. The Sentry item under Tech debt is stale.

### 2026-12-24 — docs: i18n and formatting rule

- **Type:** docs
- **Summary:** Added `.claude/rules/i18n-formatting.md`. It covers translated copy through `react-i18next`, dates in the gym's timezone, calendar dates as `PlainDate`, money from server `{ amountMinor, currency }`, and units stored as kg/cm/m. It loads for `src/**/*.ts(x)`.
- **Areas:** `.claude/rules/i18n-formatting.md`, `.claude/rules/coding-standards.md` (section 7 strings bullet now points to the new rule), `.claude/rules/ai-development.md` (rule map row and section 9 checklist item)
- **Architecture impact:** None yet. The rule plans `src/core/i18n/`, `src/locales/`, `src/shared/utils/format/` and `useFormatters()` in `features/preferences`. None of these exist yet.
- **Decisions & assumptions:** Strings go through `t()`, not a strings module. Adding `i18next`, `react-i18next` and `expo-localization` needs approval first. `expo-localization` needs a new development build.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** The first i18n change sets the `test` script to `TZ=UTC jest`, bumps the preferences store to version 2 with `migrate`, and replaces the hardcoded `accessibilityLabel` and tab titles in the scaffold.

### 2026-12-24 — chore: move AI rules to Claude Code only

- **Type:** chore
- **Summary:** Moved the 15 rule files from `.cursor/rules/` into `.claude/rules/` and deleted `.cursor/` and `.kiro/`, which held identical copies. Rules marked `alwaysApply` in Cursor load in every session. Rules that were scoped by glob now use Claude's `paths` frontmatter. Cross-references now say `.claude/rules/` and `<name>.md` instead of `.cursor/rules/` and `<name>.mdc`.
- **Areas:** `.claude/rules/**`, removed `.cursor/rules/**` and `.kiro/steering/**`
- **Architecture impact:** None. There is one rule source now, not two copies that could drift apart.
- **Decisions & assumptions:** Dropped the Cursor `description` field because Claude rules only read `paths`. `absolute-imports` was `alwaysApply` with globs, so it stays always loaded.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-08 — docs: Tailwind-config-first rule

- **Type:** docs
- **Summary:** Added a Cursor and Kiro rule that new visual values go into the theme tokens and `tailwind.config.ts` before any component uses them. Older rules that still named `tailwind.config.js` and a light/dark token map were updated to match.
- **Areas:** `.cursor/rules/tailwind-config.md`, `.kiro/steering/tailwind-config.md`, `.cursor/rules/ui-design-system.md`, `.cursor/rules/architecture.md`, `.cursor/rules/coding-standards.md`, `.cursor/rules/ai-development.md`, and the matching `.kiro/steering/` files
- **Architecture impact:** None. Styling still comes from `tailwind.config.ts` and `src/shared/theme/`.
- **Decisions & assumptions:** Same text in both rule folders. Spacing stays on Tailwind's default scale, so a new spacing token is not the default path.
- **Verification:** Not a code change. typecheck not run.
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** None.

### 2026-12-08 — fix: align theme and Tailwind with the design system

- **Type:** fix
- **Summary:** Removed the parallel spacing scale, renamed color tokens to the design-system names, and stopped referencing Manrope files that are not in the app. Shared `Text` is exported. Web theme rendering stays on the default theme until mount so server and client markup match.
- **Areas:** `tailwind.config.ts`, `src/shared/theme/**`, `src/shared/components/**`, `src/providers/**`, `src/core/query/client.ts`
- **Architecture impact:** Spacing and control sizes use Tailwind's default scale. `className` for `expo-image`, gesture root, and safe area is registered once in `interop.ts`.
- **Decisions & assumptions:** Kept the four named themes (neon, light, midnight, crimson). Did not add an auth guard or a home feature. Did not install ESLint or a font package.
- **Verification:** typecheck ✅ · lint ⚠️ no ESLint config · jest not run · iOS/Android/web device ⚠️ not run
- **Release impact:** OTA-safe. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Add `eslint-config-expo` and the import layer rules. Embed a font with `expo-font` before switching `font-bold` to a dedicated family.

### 2026-12-08 — arch: project folder structure

- **Type:** arch
- **Summary:** Replaced the Expo starter with the feature/core/shared route layout. Root layout mounts `AppProviders`. Auth and workout routes render shell screens only.
- **Areas:** `src/app/**`, `src/features/**`, `src/core/**`, `src/shared/**`, `src/providers/**`, `app.config.ts`, `tailwind.config.ts`, `metro.config.js`
- **Architecture impact:** `app.json` moved to `app.config.ts`. NativeWind, the theme, and the Query client are wired. Domain modules are not implemented.
- **Decisions & assumptions:** No auth guard until a real session exists. Home tab renders `Screen` directly because there is no home feature. Kept the existing Sentry plugin even though the package is missing.
- **Verification:** typecheck ✅ · lint ❌ blocked by the missing Sentry plugin · jest not run · iOS/Android device ⚠️ not run
- **Release impact:** Native build required if Sentry or other native plugins change. No SQLite migration. No backend change. No new env var.
- **Follow-ups:** Install or remove `@sentry/react-native`. Add the session guard when auth exists. Fill feature layers only when each feature is built.
