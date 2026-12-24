---
paths:
  - ".github/**"
  - "eas.json"
  - "app.config.ts"
  - "package.json"
---

# Git & Releases (solo developer)

One person builds this app, so nothing here needs a second reviewer. CI, store releases, OTA updates and monitoring are in `docs/rules-later/git-deploy.md`; read it before the first build or release.

- Work on a short branch (`feat/login`, `fix/token-refresh`) and merge it when `pnpm run check` passes. A pull request is optional.
- Commits follow Conventional Commits: `feat(auth): add login screen`. Imperative, lowercase, at most 72 characters. The body says why.
- One topic per commit. Keep formatting-only changes in their own commit.
- Claude commits, pushes or merges only when asked, and never force-pushes `main`.
- Before merging a change to login, tokens, database migrations or `app.config.ts`, ask Claude for a review (`/code-review`). It stands in for the second pair of eyes.
- Never commit `.env*` (except `.env.example`), keys or certificates.
- A change to native packages, plugins, permissions, app name, scheme or icons needs a **new build**. Say so in the commit body.
- Commit `pnpm-lock.yaml` with every dependency change.
