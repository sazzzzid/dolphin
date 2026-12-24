---
paths:
  - "src/features/**/components/*Form*.tsx"
  - "src/features/**/hooks/*Form*.ts"
  - "src/features/**/schemas/**"
  - "src/features/auth/screens/**"
  - "src/shared/components/form/**"
  - "src/core/errors/**"
---

# Forms

The **one** place for form rules: schema, types, errors, submit states, keyboard and server errors. Other rules link here instead of repeating it.
Stack: React Hook Form 7 · `@hookform/resolvers` (`zodResolver`) · Zod 4 · TanStack Query mutations · `shared/components/form`.
Related: `api-data.md` (mutations, `AppError`, `toAppError`), `security-auth.md` section 7 (input sanitisation), `ui-design-system.md` (tokens, a11y, toasts), `i18n-formatting.md` (messages, number/unit input), `offline-database.md` (outbox, online-only writes), `react-native-expo.md` section 10 (keyboard wrapper).

## 0. Rules at a glance

1. Every form has one Zod schema in `features/<x>/schemas/`. Its TypeScript types come from the schema (`z.input` / `z.output`), never hand-written.
2. Form state lives only in React Hook Form. No `useState` per field, and no form state in Zustand or the Query cache.
3. Field errors show **inline under the field** via `FormField`, after the field is touched or the form is submitted. Errors that don't belong to a field show in **one** form-level slot above the submit button.
4. The submit button is disabled and shows a spinner while submitting. A second tap, a second Enter, or a retry with a new key can't create a second request.
5. Return keys move to the next field. Submitting an invalid form focuses and scrolls to the first invalid field.
6. Server `fieldErrors` are mapped onto fields with `setError`. Unknown fields go to the form-level slot. Raw server text is never shown.

## 1. Files and naming

```
src/features/<x>/
  schemas/<entity>.schema.ts      # DTO schemas (API) + <name>FormSchema (UI) + mappers
  components/<Name>Form.tsx       # the form UI: fields, layout, submit button
  hooks/use<Name>Form.ts          # useForm setup, submit handler, server-error mapping (optional when trivial)
  hooks/use<Verb><Resource>.ts    # the useMutation the form calls
src/shared/components/form/
  FormField.tsx  FormInput.tsx  FormSelect.tsx  FormErrorSummary.tsx  index.ts
src/core/errors/
  applyServerErrors.ts            # AppError → setError (section 6). In core because shared/ can't import AppError
```
- `shared/components/form/` doesn't exist yet (`src/shared/components/` has only `layout/Screen.tsx` and `ui/Text.tsx`). Build these primitives first, before the first real form, and **never** inline a field + label + error trio in a feature.
- Schema names: `<name>FormSchema` (UI), `<name>RequestSchema` (API body). Types: `<Name>FormInput`, `<Name>FormValues`.

## 2. Schema and types

### 2.1 One schema per form, the source of all types
```ts
// features/profile/schemas/profile.schema.ts
import { z } from 'zod';

export const editProfileFormSchema = z.object({
  fullName: z.string().trim().normalize('NFC').min(1, 'profile:errors.nameRequired').max(100, 'common:errors.tooLong'),
  email: z.string().trim().toLowerCase().max(254, 'common:errors.tooLong').pipe(z.email('common:errors.emailInvalid')), // trim first: z.email().trim() rejects "a@b.com "
  phone: z.string().trim().transform(toE164).pipe(z.string().regex(E164, 'common:errors.phoneInvalid')),
  // Optional number: a blank field holds '' (not undefined), so map it before the range check.
  heightCm: z
    .string()
    .transform((text) => (text.trim() === '' ? undefined : parseHeightInputOrNaN(text)))
    .pipe(z.number('profile:errors.heightRange').min(50, 'profile:errors.heightRange').max(250, 'profile:errors.heightRange').optional()),
});

export type EditProfileFormInput = z.input<typeof editProfileFormSchema>;   // what the fields hold
export type EditProfileFormValues = z.output<typeof editProfileFormSchema>; // what submit receives

export const toUpdateProfileRequest = (v: EditProfileFormValues): UpdateProfileRequest => ({ ... });
```
- **Form schema ≠ request schema.** The form schema describes what the user edits (text inputs hold strings). The request schema matches the API contract (`api-data.md` section 11). A pure mapper `to<Action>Request(values)` in the same file converts one to the other. Never send form values to the API directly.
- Normalise in the schema (`security-auth.md` section 7): `.trim()`, lowercase emails, E.164 phones, NFC names, and an explicit `.max()` on **every** text field. **Never trim or change passwords.** New passwords are 12 to 128 characters, to match the backend.
- Numbers, weights, heights and money are typed as **strings** and parsed in the schema with the locale-aware parsers (`i18n-formatting.md` sections 5–6). Never use `Number(text)` in a component.
- Cross-field rules (password confirm, date ranges) use `.superRefine` / `.refine` with `path: ['field']`, so the error lands on a field.
- Client validation **mirrors** the server for UX only. The server has the final say (`business-rules.md` section 12). Thresholds that come from gym settings (freeze max days, required profile fields) are passed in: build the schema with a factory `makeFreezeFormSchema({ maxDays })`. Never hardcode them.

### 2.2 Error messages are translation keys
- Every Zod message is an i18n key (`'profile:errors.nameRequired'`), never English text, and never Zod's default message. `FormField` translates it with `t()`.
- This resolves "show the Zod message" vs "never show Zod messages" in `ui-design-system.md`: we show **our** messages, which are keys we define in the schema.
- Give every rule its own key. A field with no custom message falls back to `common:errors.invalid`, but reviewers should treat that as missing copy.

### 2.3 Wiring
```ts
const form = useForm<EditProfileFormInput, unknown, EditProfileFormValues>({
  resolver: zodResolver(editProfileFormSchema),
  defaultValues,                       // complete object: every field, '' not undefined
  mode: 'onTouched',                   // first validation on blur
  reValidateMode: 'onChange',          // then live while fixing
  shouldFocusError: true,
});
```
- `defaultValues` is always complete. Uncontrolled→controlled warnings and stale `isDirty` come from missing keys.
- Edit forms seed `defaultValues` from query data (the one allowed copy of server data, `api-data.md` section 2). If the data arrives after mount, call `reset(mapToFormInput(data))` **once**, guarded so a background refetch doesn't wipe the user's edits (`if (!form.formState.isDirty)`).
- Read field values in render with `useWatch({ name })`. Never call `watch()` at the form root (`animation-performance.md`).

## 3. Where errors appear

| Error | Where | Component |
| --- | --- | --- |
| Field validation (Zod) | Directly under the field, after the field is touched or the form is submitted | `FormField` |
| Server error for a known field (`fieldErrors`) | Same place as a Zod error, via `setError` | `FormField` |
| Server validation with no matching field, or a domain code (`FREEZE_LIMIT_REACHED`) | Form-level slot above the submit button | `FormErrorSummary` (`root.server` error) |
| `NETWORK` / `TIMEOUT` / `SERVER` / `UNKNOWN` on submit | `Toast` (error variant) with Retry. All input is kept | `ui-design-system.md` section 12 |
| `UNAUTHORIZED` | No form message. The refresh/logout flow handles it | — |
| Offline, online-only form | Banner above the form, with the submit button disabled and an explanation | section 4.4 |

- `FormField` renders label → control → hint **or** error (never both), and links them for screen readers. The error text uses the `destructive` token plus an icon, never colour alone.
- Error text sits in a fixed slot under the field. The layout may grow, but must never jump the field the user is typing in.
- Don't show errors on untouched fields before the first submit. Don't remove an error until the field is valid again.
- After a failed submit, announce a summary (`AccessibilityInfo.announceForAccessibility(t('common:forms.errorsSummary', { count }))`) and move focus to the first invalid field (section 5.2).

## 4. Submit, disabled and in-progress states

### 4.1 The submit handler
```ts
const mutation = useUpdateProfile();                 // from hooks/useUpdateProfile.ts
const idempotencyKey = useRef<string | null>(null);

const isSending = useRef(false);

const submit = form.handleSubmit(async (values) => {
  Keyboard.dismiss();
  form.clearErrors('root');
  idempotencyKey.current ??= newIdempotencyKey();     // one key per logical submission
  try {
    await mutation.mutateAsync({ body: toUpdateProfileRequest(values), idempotencyKey: idempotencyKey.current });
    idempotencyKey.current = null;
    // success: navigate / toast / reset(values) — in the component via callbacks
  } catch (error) {
    const appError = toAppError(error);
    const isShownInForm = applyServerErrors(form, appError, PROFILE_FIELD_MAP);   // section 6
    if (isShownInForm) idempotencyKey.current = null;   // rejected: the corrected form is a new submission
    else showErrorToast(appError);                      // network, timeout, server
  }
});

// The guard sits OUTSIDE handleSubmit, which marks the form as submitting before it calls the callback.
const onSubmit = async () => {
  if (isSending.current) return;
  isSending.current = true;
  try {
    await submit();
  } finally {
    isSending.current = false;
  }
};
```
- Always `await mutateAsync` inside `handleSubmit`, so `formState.isSubmitting` stays `true` for the whole network call. `mutate()` (fire and forget) ends `isSubmitting` straight away and lets a double submit through.
- The same handler is wired to the submit button **and** the last field's `onSubmitEditing`.
- **Reuse the idempotency key across retries** of the same submission, and clear it after success or after the user edits the form. A retry after a timeout must not create a second record (`security-auth.md` section 6, `offline-database.md` section 9). `newIdempotencyKey()` lives in `core`. `expo-crypto` (`randomUUID`) is referenced in `offline-database.md` but **isn't installed**, so propose it before the first idempotent form.
- Successful edits call `reset(values)` so `isDirty` goes back to `false`.

### 4.2 Button states
| State | Submit button |
| --- | --- |
| Idle, valid or invalid | **Enabled.** Tapping an invalid form shows the errors and focuses the first one. Don't disable the button just because the form is invalid; users can't tell why. |
| Edit form, nothing changed | Disabled (`!isDirty`), with label text that still makes sense |
| Submitting (`isSubmitting`) | `Button isLoading`: spinner, disabled, `accessibilityState={{ busy: true, disabled: true }}`. The label stays (no layout jump) |
| Offline + online-only action | Disabled, with the offline banner explaining why |
- While submitting, inputs are `editable={false}`, so values can't change under an in-flight request. The rest of the screen stays usable.
- No full-screen loader for form submits (`ui-design-system.md` section 11).

### 4.3 Double-submit prevention (all three are required)
1. `isSubmitting` disables the button (above).
2. Guard with a ref **outside** `handleSubmit` (above). A check of `formState.isSubmitting` inside the callback is unreliable. This covers a fast double tap before the re-render, and Enter on the keyboard.
3. The backend `Idempotency-Key` is the final guard for money, bookings, check-ins and any create action.

### 4.4 Offline
- Online-only forms (payments, account deletion, ownership transfer, anything `offline-database.md` marks online-only): disabled offline, with an explanation. **Never** queue them.
- Queueable forms (workout log, measurements) write to the outbox and show the honest pending state ("Saved — will sync"), never "Saved" as if confirmed.

### 4.5 Leaving with unsaved changes
- If the form `isDirty` and isn't submitting, back navigation shows a `ConfirmDialog` ("Discard changes?"). Use Expo Router's prevent-remove API for SDK 58 (check the versioned docs). Never block navigation after a successful submit.
- Long forms (workout session, meal log, onboarding) save drafts to SQLite (`react-native-expo.md`). Restore offers a choice; never silently prefill.

## 5. Keyboard

### 5.1 Layout and field chaining
- Every form screen uses the shared `KeyboardAvoider` (`react-native-expo.md` section 10), with `keyboardShouldPersistTaps="handled"` and `keyboardDismissMode="interactive"` (iOS) / `"on-drag"` (Android).
- Long forms and sticky submit footers need `react-native-keyboard-controller` (`KeyboardAwareScrollView`, `KeyboardStickyView`). **It isn't installed yet.** It needs approval and a dev build. Until then, keep forms short enough that `KeyboardAvoider` plus the scroll in section 5.2 work.
- Chain fields with RHF instead of hand-made refs:
  ```tsx
  <FormInput name="email" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => form.setFocus('phone')} />
  <FormInput name="phone" returnKeyType="done" onSubmitEditing={onSubmit} />
  ```
  `FormInput` passes RHF's `field.ref` to the `TextInput`, so `setFocus` and `shouldFocusError` both work. Use `submitBehavior="submit"` on the non-last fields so the keyboard stays up while focus moves (don't use the deprecated `blurOnSubmit`).
- Set the input metadata on every field: `keyboardType` (`email-address`, `phone-pad`, `decimal-pad`), `autoCapitalize`, `autoCorrect={false}` for emails, codes and names where suitable, `autoComplete` + `textContentType` (`email`, `password`, `newPassword`, `oneTimeCode`, `tel`), and `secureTextEntry` for passwords. This is what makes autofill and password managers work.
- Inside bottom sheets, use `BottomSheetTextInput` (via a `FormInput` variant) with `keyboardBehavior="interactive"` and `android_keyboardInputMode="adjustResize"`.

### 5.2 Scrolling to the field with an error
- On invalid submit, RHF's `shouldFocusError` focuses the first invalid **registered** field in field order. With `KeyboardAwareScrollView`, focusing scrolls it into view.
- Without it, `FormField` registers its position (`onLayout` relative to the form's `ScrollView`). `FormErrorSummary` exposes `scrollToFirstError()`, which scrolls to `y - 16` and then focuses the field.
- **Non-text fields** (`FormSelect`, date picker, switches) must give RHF a ref with a `focus()` method that scrolls them into view and moves accessibility focus (`AccessibilityInfo.setAccessibilityFocus`). Otherwise `shouldFocusError` silently skips them.
- Field order in the schema matches the visual order, so "first error" means the topmost one.
- The same focus-and-scroll runs after server errors are applied (section 6).

## 6. Mapping server field errors

- `toAppError` turns 400/422 into `VALIDATION` with `options.fieldErrors: Record<string, string>` (`api-data.md` section 10). The form never parses the raw response itself.
- `applyServerErrors(form, appError, fieldMap)` is the single helper:
  ```ts
  // fieldMap: server field path → form field name, declared next to the form
  const PROFILE_FIELD_MAP = { fullName: 'fullName', email: 'email', phone: 'phone' } as const;

  export function applyServerErrors<T extends FieldValues>(form: UseFormReturn<T>, error: AppError, fieldMap: Record<string, Path<T>>) {
    if (error.code !== 'VALIDATION' && !isDomainCode(error)) return false;   // let the toast handle it
    let first: Path<T> | undefined;
    for (const [serverField, value] of Object.entries(error.options.fieldErrors ?? {})) {
      const name = fieldMap[serverField];
      const message = serverFieldErrorKey(serverField, value); // i18n key, never the server's text
      if (name) { form.setError(name, { type: 'server', message }); first ??= name; }
      else form.setError('root.server', { type: 'server', message });
    }
    if (isDomainCode(error)) form.setError('root.server', { type: 'server', message: errorMessageKey(error) });
    if (first) form.setFocus(first);
    return true;
  }
  ```
- **Server text is never shown** (`api-data.md` section 10). Today `dolphin-backend` sends English sentences in `error.fields`, not codes. Use only the **field name** to place the error, and show that field's own i18n message (or `common:errors.invalid`). If the backend starts sending codes, map them in `errorMessages.ts`.
- Every server field the endpoint can return must be in the form's `fieldMap` (nested paths as `'address.city'`). An unmapped field falls back to the form-level slot. In `__DEV__` it also logs a warning, because it means the map is incomplete.
- Server errors clear themselves when the user edits that field (RHF re-validation replaces a `type: 'server'` error). Clear `root.server` with `clearErrors('root')` at the start of each submit.
- Domain error codes without a field (`MEMBERSHIP_FROZEN`, `PLAN_ARCHIVED`) use the shared code → message map and show in `FormErrorSummary`, with the next action from `business-rules.md`.

## 7. Security and privacy

- Passwords and OTPs: `secureTextEntry`, never logged, never in analytics, and cleared from form state after submit (`resetField('password')`), success or failure (`security-auth.md` section 2).
- Never put form values in navigation params, analytics properties or crash breadcrumbs. Track `form_submitted { form: 'edit_profile', result }` only.
- Health and body-measurement fields follow `app-store-compliance.md` section 6. They're never logged or reported.

## 8. Tests (`testing-quality.md`)

- **Schema unit tests** (`it.each`): valid input; each rule's error key; normalisation (trim, lowercase, E.164); locale decimal input; output type mapped to the request by the mapper.
- **Component/integration tests** (RNTL + MSW) for every form:
  - Submitting empty shows inline errors and focuses the first field. The error summary is announced.
  - Return key moves focus to the next field. The last field submits.
  - Button is busy while the request is pending, and a double tap sends **one** request (assert the MSW call count).
  - 422 with `fieldErrors` → messages under the mapped fields, unknown field → form-level slot, first error focused.
  - Network error → toast, input kept, retry reuses the same `Idempotency-Key`.
  - Edit form: background refetch doesn't overwrite dirty input. Discard dialog on back when dirty.

## 9. Done checklist

- [ ] Schema in `schemas/`, with types inferred (`z.input` / `z.output`), a mapper to the request, every message an i18n key, and `.max()` on all text.
- [ ] Built from `FormField` / `FormInput` / `FormSelect` only. Complete `defaultValues`, `mode: 'onTouched'`.
- [ ] `handleSubmit` awaits `mutateAsync`. Button busy and disabled while submitting, guarded handler, idempotency key reused on retry.
- [ ] Return-key chaining via `setFocus`, input metadata for autofill, and invalid submit focuses and scrolls to the first error (non-text fields included).
- [ ] `applyServerErrors` with a complete `fieldMap`. No server text rendered.
- [ ] Offline behaviour and unsaved-changes guard handled. Sensitive fields cleared after submit.
- [ ] Schema, component and MSW integration tests from section 8 pass. `pnpm run typecheck` and `pnpm run lint` pass.
