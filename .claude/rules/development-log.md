# Development Log (DEVELOPMENT.md)

Update `DEVELOPMENT.md` at the end of every task that changes the repository. Skip it for questions and reviews.

- Update the sections above the log **only where the task changed them**: architecture snapshot, feature status, data & versions, dependencies & environment, backend dependencies, tech debt.
- Add one entry per task, newest first, about 10 lines at most. If a task spans several prompts, update its entry.
- Use the real date. Never record a check that wasn't run. No secrets or personal data.
- Past ~50 entries, move the oldest months to `docs/development-log/YYYY-MM.md`.

```markdown
### 2026-12-08 — feat(auth): login screen

- **Type:** feat | fix | refactor | perf | build | test | docs | chore
- **Summary:** What changed and why, in one or two sentences.
- **Areas:** `src/features/auth/**`
- **Architecture impact:** None | what changed
- **Decisions & assumptions:** choices nobody confirmed
- **Verification:** `pnpm run check` ✅ · device ⚠️ not run
- **Release impact:** JS only | native build required | new env var | backend change
- **Follow-ups:** open items
```
