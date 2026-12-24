---
paths:
  - "src/**/*.tsx"
  - "src/core/i18n/**"
  - "src/locales/**"
---

# User-Facing Text

The app will support several languages. Start with English (`en`), and build every screen so a new language only needs new catalog files.
Setup details, plurals, dates, money and units: `docs/rules-later/i18n-formatting.md`. **Read it before setting up translations, or before showing a date, amount, weight or height.**

- `i18next`, `react-i18next` and `expo-localization` aren't installed yet. Ask before installing them, and do it before the first screen with text.
- All text goes through `t()`: JSX, `placeholder`, `title`, `accessibilityLabel`, toasts and errors.
- One namespace per feature: `useTranslation('auth')`, then `t('login.title')`. From another namespace use a colon: `t('common:retry')`.
- Keys describe the meaning (`login.submitButton`), never the English sentence. Add new keys to `en` in the same change.
- Put values in with interpolation (`t('sets', { count })`). Never join strings.
- Never show text that came from the backend's error messages. Map the code to a key in `core/errors/errorMessages.ts`.
- Leave room for longer translations: no fixed-width text. Use `ps-*`, `pe-*`, `ms-*`, `me-*` instead of left/right classes.
- Money is a number in rupees (`499.5` = ₹499.50). Never `* 100` or `/ 100`.
