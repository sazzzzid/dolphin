---
description: Keep DEVELOPMENT.md updated after every task that changes code, config, architecture or behaviour
alwaysApply: true
---

# Development Log (DEVELOPMENT.md)

`DEVELOPMENT.md` (repo root) is the project's living development record. Update it **at the end of every task that changes the repository**. This is part of finishing the task (`00-ai-development.mdc` section 16), not an optional extra.

## When to update

| Task                                                                                            | Update?                                                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Feature, fix, refactor, performance, tests, dependency, config, native/build, docs/rules change | ✅ Add log entry + update affected snapshot sections               |
| Architecture change (new layer/folder/pattern, core module change, new library)                 | ✅ Entry + **Architecture snapshot** + ADR link if one was written |
| Pure Q&A, explanation, review with no file changes                                              | ❌ No update                                                       |
| Task aborted / blocked with no changes                                                          | ❌ No entry; report blocker to user instead                        |

## File structure (keep these sections, in this order)

1. **Architecture snapshot**: current layers, key modules, state ownership, notable patterns. _Edit in place_ so it always describes the code as it is now.
2. **Feature status**: table of features with status (`planned` / `in progress` / `done` / `blocked`) and notes.
3. **Data & versions**: SQLite `user_version` + latest migration, persisted Zustand store versions, API version, runtime/fingerprint notes.
4. **Dependencies & environment**: notable packages added/removed (with reason), env vars (names only, never values).
5. **Backend dependencies**: endpoints/contracts the app relies on or is waiting for.
6. **Tech debt & known issues**: open items with ticket refs; remove them when resolved.
7. **Development log**: entries **newest first**.

## Log entry format

```markdown
### 2026-12-08 — feat(membership): renewal flow

- **Type:** feat | fix | refactor | perf | arch | build | test | docs | chore
- **Summary:** One–two sentences on what changed and why.
- **Areas:** `src/features/membership/**`, `src/core/api/interceptors.ts`
- **Architecture impact:** None | <what changed + link to ADR>
- **Decisions & assumptions:** <choices made without explicit confirmation>
- **Verification:** typecheck ✅ · lint ✅ · jest (membership) ✅ · iOS/Android device ⚠️ not run
- **Release impact:** OTA-safe | Native build required | SQLite migration 0004 | Backend change required | New env var
- **Follow-ups:** <open items / tickets>
```

## Rules

- Use the **real current date** (from session context). Never invent dates, ticket numbers, test results or verification.
- The entry must match the final report to the user. Same verification status, assumptions and limitations. **Never mark something verified in the log that wasn't verified.**
- Keep entries short (≤ ~12 lines). Link to files, PRs, ADRs instead of pasting code.
- Update snapshot sections **only where the task changed them**. Don't rewrite unrelated sections.
- One entry per task. If a task spans several prompts, update the same entry rather than adding duplicates.
- Never include secrets, tokens, env values, personal data, or real member/gym data.
- `DEVELOPMENT.md` is the internal engineering record. `CHANGELOG.md` (generated from commits) and store release notes remain the release-facing documents (`git-deploy.mdc` section 8). Don't duplicate them.
- **Size control:** when the log exceeds ~50 entries, move entries older than the current month to `docs/development-log/YYYY-MM.md` and leave a link in place.
- If `DEVELOPMENT.md` doesn't exist yet, create it from the template structure above before adding the first entry.
