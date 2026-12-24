# i18n & Formatting — Languages, Dates, Money, Units

Covers every user-facing string, date, time, amount and measurement in the app, shown or typed in.
Related: `business-rules.md` (money, validity, attendance), `api-data.md` (Zustand preferences, contracts), `architecture.md` (layers), `testing-quality.md` (timezone-pinned tests), `ui-design-system.md` (a11y labels).
**Decided:** the app will support several languages. Start with `en`, and build every screen so another language only needs new catalog files.

## 0. Rules at a glance

1. All user-facing text goes through `t()` from `react-i18next`. No literals in JSX, props or toasts.
2. Formatting happens **only** in `shared/utils/format/`. No `toLocale*String`, no `Intl.*` in components, no hardcoded `₹`, `kg`, `lb`.
3. Gym dates and times use the **gym's timezone**. Personal data (workouts, food, weight) uses the device's.
4. Calendar dates (`YYYY-MM-DD`) are never passed to `new Date()`.
5. Money is **rupees as a number** from the server (`499.5` = ₹499.50). The app formats it and never computes amounts (`business-rules.md` section 4).
6. Body and workout metrics are stored in **kg, cm, m, g, ml, kcal**. Conversion happens only at display and input time, using the member's unit preferences.
7. Counts use plural keys. Values go in through interpolation, never string concatenation.

## 1. Current state and required setup

No i18n library is installed yet, and `preferences.store.ts` holds only `theme`. Set up the packages below, **with approval** (`ai-development.md` section 5), before the first screen with user-facing copy:

| Package | Why | Native? |
| --- | --- | --- |
| `i18next`, `react-i18next` | Translation runtime, plurals, interpolation, typed keys | No (JS only, OTA-safe) |
| `expo-localization` | Device locale and region for defaults | **Yes**: needs a new development build. Use the config plugin with `supportedLocales`. |
| `@formatjs/intl-*` polyfills | Only if a runtime check shows Hermes lacks what we use (section 7) | No |

- **Don't add** `date-fns`, `dayjs`, `luxon`, `moment`, `i18n-js`, `react-intl` or a unit-conversion package. `Intl` plus the small utils in section 6 cover everything here.
- Install with `npx expo install <pkg>`. Follow the Expo SDK 58 versioned docs (`AGENTS.md`), not memory, for `expo-localization` API names.

## 2. Where the code lives (respects `architecture.md` section 9)

```
src/core/i18n/
  index.ts            # i18next init, language detection, fallback 'en'; exports i18n, changeLanguage
  resources.ts        # imports catalogs; typed resources for declaration merging
  i18next.d.ts        # CustomTypeOptions → typed t() keys
src/locales/<lang>/<namespace>.json   # en/common.json, en/workouts.json, en/errors.json …
src/shared/utils/format/
  date.ts  money.ts  number.ts  units.ts  index.ts   # pure; every input explicit (locale, timeZone, unit)
  types.ts            # PlainDate, unit unions
src/features/preferences/
  store/preferences.store.ts   # + language, unitSystem, weightUnit, lengthUnit, distanceUnit
  hooks/useFormatters.ts       # binds locale + timeZone + units → formatters
```

- `shared/utils/format/*` is **pure**. It never reads stores, the device or tenant state. Callers pass `locale`, `timeZone` and `unit` explicitly, which also keeps it trivially testable.
- Money formatting lives only in `shared/utils/format/money.ts`.
- `useFormatters()` is the **only** way screens and components get formatters. It reads the preferences store and the timezone. The gym's timezone isn't in any app API yet, so use the device timezone for personal data, and **ask** before showing gym times.
- `core/i18n` imports nothing from `features`. Language changes flow `preferences store → changeLanguage()`, wired in `providers/`.

## 3. User-facing text

### 3.1 Library and catalogs
- Use `react-i18next` only. `useTranslation('<namespace>')` in components, and `i18n.t()` only in non-React code inside `core/` or `features/*/services`.
- `en` is the source language and the fallback. Add every new key to `en` in the same change.
- Namespaces match features: `common`, `auth`, `onboarding`, `workouts`, `progress`, `nutrition`, `subscription`, `profile`, `notifications`, `errors`, `units`.
- Keys are semantic and nested. Inside `useTranslation('workouts')` write `t('detail.startButton')`; from another namespace write `t('workouts:detail.startButton')`, with a colon. Never use the English sentence as the key, or `text1`.
- Turn on typed keys via `CustomTypeOptions` so a missing key fails `pnpm run typecheck`.

### 3.2 What counts as user-facing (all need `t()`)
- JSX text and `<Text>` children.
- `accessibilityLabel`, `accessibilityHint`, `placeholder` and `title` props, and navigator `options.title`.
- Toasts, alerts, sheet titles, empty/error states and notification copy rendered in-app.

```tsx
// ❌ Current scaffold pattern — fix whenever you touch these files
<Screen accessibilityLabel="Workouts" />
<Screen accessibilityLabel={`Workout ${workoutId}`} />
<Tabs.Screen name="index" options={{ title: 'Home' }} />

// ✅
const { t } = useTranslation('workouts');
<Screen accessibilityLabel={t('list.screenLabel')} />
<Screen accessibilityLabel={t('detail.screenLabel', { name: workout.name })} />
<Tabs.Screen name="index" options={{ title: t('common:tabs.home') }} />
```

### 3.3 Interpolation, plurals, rich text
```ts
// ❌
`${count} sets`;  t('sets') + ' ' + count;  count === 1 ? 'day' : 'days'
// ✅
t('workouts:sets', { count })   // "sets_one": "{{count}} set", "sets_other": "{{count}} sets"
```
- Use i18next plural suffixes (`_zero`, `_one`, `_few`, `_many`, `_other`). `_zero` is only for real special copy ("No sets yet").
- Format values **before** interpolating them: `t('subscription:price', { price: fmt.money(plan.price) })`. Never format inside catalogs.
- Use `<Trans>` with named components for bold or linked parts. Never split one sentence across several keys.
- Keys that share English text but differ in meaning stay separate (a "Log" verb button and a "Log" noun heading).

### 3.4 Dynamic keys and server data
- Server enums map to keys through a typed `Record<Enum, Key>` with a fallback key for unknown values. This matches the tolerant readers in `business-rules.md` section 12:
  ```ts
  const STATUS_KEY = { active: 'status.active', expired: 'status.expired', frozen: 'status.frozen' } as const;
  t(STATUS_KEY[status] ?? 'status.unknown');
  ```
- Never build keys from free data (`t(\`plan.${plan.name}\`)`).
- **Not translated:** gym-authored content (plan names, descriptions, exercise names, announcements). Render it as plain text (`security-auth.md` section 5).
- Domain error codes keep their single mapping point (`core/errors/errorMessages.ts`, `business-rules.md` section 12), but that file maps **code → translation key** (`errors:MEMBERSHIP_FROZEN`), not to English strings. Raw server messages are never shown.

### 3.5 Layout readiness
- Leave ~40% extra space for longer translations. No fixed-width text containers. Use `numberOfLines` plus `flexShrink`.
- Use logical NativeWind utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`) instead of `pl/pr/ml/mr/left/right`, so RTL needs no rewrite. Directional `lucide` icons (chevrons, back) flip with layout direction. Others don't.
- RTL isn't shipped yet. Don't turn on `forcesRTL`, and don't change `expo-localization` RTL config without approval (it's a native config change).

## 4. Dates and times

### 4.1 Know which kind you have

| Kind | Examples | Wire format (Zod) | App type |
| --- | --- | --- | --- |
| **Instant** | Attendance `checkedInAt`, payment `createdAt`, class `startsAt`, `lastSyncedAt` | ISO-8601 UTC `z.iso.datetime()` | `string` (ISO) → `Date` inside formatters |
| **Calendar date** | Date of birth, a workout's planned day, a date-only `validUntil` | `YYYY-MM-DD` `z.iso.date()` | `PlainDate` (branded string) |

- **Never** call `new Date('YYYY-MM-DD')`. It parses as UTC midnight and shows **the previous day** in negative-offset zones. The same goes for a Prisma `@db.Date` serialised as `…T00:00:00.000Z`. Normalise that to `PlainDate` once, in the DTO→model transform (`.transform((s) => s.slice(0, 10))`). Nothing downstream ever sees the ISO form.
- `validFrom` / `validUntil`: use whatever the backend contract defines. If the contract doesn't say whether it's an instant or a calendar date, **ask**. Don't guess (`ai-development.md` section 6).
- SQLite keeps instants as ISO-8601 UTC `TEXT` (`offline-database.md`) and calendar dates as `YYYY-MM-DD` `TEXT`.

### 4.2 Timezone
- Every **gym** instant (check-in, class, payment) is formatted with the gym's timezone (an IANA name, e.g. `Asia/Kolkata`). No app API returns it yet, so ask before building one of these screens. Formatters have **no default timezone**: `timeZone` is a required parameter.
- **Personal** data (workouts, food, weight) uses the device timezone, read once in `useFormatters` via `Intl.DateTimeFormat().resolvedOptions().timeZone`. Never read it in components.
- If the gym's timezone differs from the device's, booking, class and check-in times add the zone label (`7:00 am IST`), using `showZone: true`.
- A screen listing records from several gyms formats each one with **that record's** gym timezone.
- Calendar dates are formatted **without any timezone shift**. Build them with `Date.UTC(y, m - 1, d)` and format with `timeZone: 'UTC'`.

### 4.3 No business date maths in the app
- Countdown labels ("Expires today", "3 days left") come from the server's `daysRemaining`, `status` and `isInGracePeriod` (`business-rules.md` section 6). **Don't** compute them from `validUntil - now`.
- The client may do date maths only for UI that doesn't affect access or money: grouping a list by day, a calendar strip, relative "2 h ago". Grouping uses the calendar day **in the gym timezone** (`toPlainDateInZone(instant, tz)`), never `getDate()` on a device-local `Date`.
- Never compute day counts as `ms / 86_400_000`, because DST days aren't 24 hours.

### 4.4 Sending dates
- Instants are mostly server-stamped (attendance uses the server timestamp; device time is never sent as truth). Where the app must send one, use `new Date().toISOString()`.
- Date-picker results become `PlainDate` via `toPlainDate(date)`, built from `getFullYear()`, `getMonth() + 1` and `getDate()`. **Never** use `toISOString().slice(0, 10)`, which can shift the day.

### 4.5 Presets
Components don't pass ad-hoc `Intl` options. They use presets:

| Preset | `en-IN` | Use |
| --- | --- | --- |
| `fmt.date(v)` | 31 Dec 2026 | Cards, lists |
| `fmt.date(v, 'long')` | Thursday, 31 December 2026 | Detail screens |
| `fmt.time(v)` | 7:00 am | Class slots, check-in |
| `fmt.dateTime(v)` | 24 Dec, 9:00 am | History |
| `fmt.relative(v)` | 2 hours ago | Feeds, for anything under 7 days old; older items use `date` |
| `fmt.dateRange(a, b)` | 1–31 Dec 2026 | Membership period |

- 12-hour vs 24-hour time and day/month order follow the locale. Never hardcode patterns (`DD/MM/YYYY`, `HH:mm`).

## 5. Money

- Shape and rules come from `business-rules.md` section 4: a plain number in rupees, at most 2 decimals, all amounts from the server, no client recalculation.
- The currency is always **INR**. It's set once, in `format/money.ts`. Never take it from the device locale, and never write `₹` or `INR` in UI code.
- `fmt.money(rupees)` uses `Intl.NumberFormat(locale, { style: 'currency', currency: 'INR' })`. Never divide by 100. The locale decides grouping (`en-IN` → ₹1,49,999.00).
- Always show 2 decimals, to match the admin website.
- `fmt.money(rupees, { trimZeroDecimals: true })` (`₹1,499`) is allowed on plan cards only, never on payment history, receipts or totals.
- Refunds and credits: pass the negative number and let `Intl` render the sign. Never prefix `-` to a formatted string.
- Price inputs: `parseRupees(text)` → `number | null`. It accepts digits with up to 2 decimals and rejects anything else, like `parseRupees` on the admin website.
- Never sum amounts in the app. Show the server's total.

## 6. Units

### 6.1 Canonical units (storage, API, SQLite, analytics)

| Quantity | Canonical | Display options | Name suffix (`coding-standards.md`) |
| --- | --- | --- | --- |
| Body weight, lifted weight | kg | kg, lb | `weightKg` |
| Height, body measurements | cm | cm, in (height as ft + in) | `heightCm`, `waistCm` |
| Cardio distance | m | km, mi | `distanceM` |
| Food quantity | g / ml | g, oz / ml, fl oz | `quantityG`, `volumeMl` |
| Energy | kcal | kcal | `energyKcal` |
| Duration | s | localized `h min s` | `durationSec` |

- Conversion constants are exact and live in `units.ts` only: `LB_PER_KG = 1 / 0.45359237`, `CM_PER_IN = 2.54`, `M_PER_MI = 1609.344`, `G_PER_OZ = 28.349523125`, `ML_PER_FL_OZ = 29.5735295625`. Never use `2.2`.
- **Store full precision. Never round before saving.** A member who logs `100 lb` must see `100 lb` again, so the app stores `45.359237`, not `45.4`. Rounding happens only in display formatters.

### 6.2 Preferences (Zustand, `features/preferences`)
- The persisted store adds `language`, `unitSystem: 'metric' | 'imperial'` and optional overrides `weightUnit`, `lengthUnit`, `distanceUnit` (people mix kg with ft/in). This changes the persisted shape, so bump `version` to 2 and add `migrate` (`api-data.md` section 3).
- Defaults, in order: the member's saved value → the gym's `defaultUnitSystem`, **if the API provides it (ask)** → the device region from `expo-localization` (`US`, `LR`, `MM` → imperial; everything else metric).
- Changing units only changes the display. It never rewrites stored values.

### 6.3 Display
- `fmt.weight(kg, { context: 'body' | 'lift' })`. Body weight shows 1 decimal. Lifts show 1 decimal in kg and the nearest 0.5 in lb.
- `fmt.height(cm)` shows `175 cm` or `5 ft 9 in`. `fmt.length(cm)` shows body measurements to 0.5.
- `fmt.distance(m)` shows `5.2 km` / `3.2 mi`, with whole metres under 1 km.
- Numbers use the locale's separators (`72,5 kg`). Labels come from the `units` namespace (`"kg": "{{value}} kg"`). Don't depend on `Intl.NumberFormat` `style: 'unit'`, whose Hermes support is uncertain.
- Charts (Skia, `progress`) convert the whole series once in `select`, show the unit in the axis label, and keep the a11y summary in the member's unit.

### 6.4 Input (RHF + Zod)
- Fields show the member's unit. Zod `transform` converts to canonical with `parseWeightInput` / `parseHeightInput` / `parseDistanceInput`. Each accepts both `.` and the locale's decimal separator and returns `null` for invalid input.
- Imperial height uses two fields (ft, in), not free text.
- Range checks run in canonical units (body weight 20–350 kg, height 50–250 cm), so they don't depend on the selected unit. Error copy shows the limit in the member's unit.

## 7. Runtime (Hermes)

- Hermes `Intl` support is partial and changes between versions. Before relying on `timeZone`, `formatRange`, `RelativeTimeFormat` or `PluralRules`, check each on the shipped runtime with the matching `@formatjs/<pkg>/should-polyfill`.
- If polyfills are needed, they load from one file (`src/core/i18n/polyfills.ts`), imported first in `src/app/_layout.tsx`, before `react-native-gesture-handler`. Load locale data only for shipped languages, and only the timezone data needed, not `add-all-tz`, unless a gym timezone outside the subset appears.
- Verify on an **Android release build** (`animation-performance.md` section 14). The dev build and Jest (Node `Intl`) can hide gaps.

## 8. Tests (`testing-quality.md`)

- The `test` script must pin `TZ=UTC` (`"test": "TZ=UTC jest"`). `package.json` currently runs plain `jest`, so fix it in the first i18n change. Gym-timezone cases pass `timeZone` explicitly.
- Mandatory cases in `shared/utils/format/__tests__/`:
  - A `PlainDate` `2026-12-31` renders "31 Dec 2026" with the process in `America/Los_Angeles`, `Pacific/Pago_Pago` (−11) and `Pacific/Kiritimati` (+14).
  - Check-in `2026-12-24T03:30:00Z` with `Asia/Kolkata` renders 9:00 am in every process TZ. `showZone` adds IST.
  - A day-grouping boundary at 23:59 and 00:01 gym time, plus a DST transition (`America/New_York`).
  - Money: `149999` → `₹1,49,999.00` in `en-IN`, `499.5` → `₹499.50`, a negative refund, `parseRupees` rejecting 3 decimals.
  - Units: `kg → lb → kg` and `cm → ft/in → cm` round-trips are lossless in storage. Rounding presets work. Comma-decimal input parses.
  - Plurals for 0, 1, 2 and 5 in every shipped language.
- Add a script (or a Jest test) that fails when a key in `en` is missing from another language, or a catalog has orphan keys.
- Snapshots must not depend on the machine's locale or TZ. Render with a fixed `i18n` instance in `renderWithProviders`.

## 9. Done checklist (add to `ai-development.md` section 9)

- [ ] No new string literals in JSX, `accessibilityLabel`/`placeholder`/`title`, or toasts. Keys exist in `en` and typecheck.
- [ ] No `new Date(<YYYY-MM-DD>)`, `toLocale*String`, `Intl.*` outside `shared/utils/format`, `toFixed` on money, or hardcoded `₹`/`kg`/`lb`.
- [ ] Gym instants use the gym timezone and personal ones the device timezone, via `useFormatters()`. Calendar dates stay `PlainDate`.
- [ ] Countdowns and status come from server fields. No client validity maths.
- [ ] Money is a rupee number from the server, formatted with `fmt.money()` only. No `* 100` or `/ 100`.
- [ ] Measurements are stored in canonical units at full precision and converted only in `units.ts`.
- [ ] Preference shape changes bump the store `version` with a `migrate`.
- [ ] Format tests added or updated. `pnpm run typecheck` and `pnpm run lint` pass.
