---
paths:
  - "src/**/*.tsx"
  - "src/**/hooks/**"
  - "src/**/store/**"
  - "src/**/*.store.ts"
---

# State Management

Where each piece of state lives, and how to share it without prop drilling.
Related: `architecture.md` (layers), `api-data.md` sections 2–3 (Query and Zustand setup), `forms.md`, `security-auth.md` (tokens).

## 1. Choose where state lives

Stop at the first "yes":

1. **Can it be calculated** from props or other state? Calculate it during render. Don't store it.
2. **Does it come from the backend?** TanStack Query. Never copy it into Zustand or `useState`.
3. **Is it a form field?** React Hook Form.
4. **Is it a token or secret?** `core/auth` / SecureStore. Never Zustand.
5. **Is it large, or needed offline?** SQLite.
6. **Does it identify what a screen shows** (an ID, or a filter a link should open)? Route params.
7. **Does only one component, or a parent and its close children, use it?** `useState` / `useReducer`. **This is the default.**
8. **Do unrelated screens need it, or must it survive leaving the screen?** Zustand.

## 2. Global or local

| Global (Zustand) | Local (`useState`) |
| --- | --- |
| Login status and the current user (`core/auth/session.store.ts`, never tokens) | Modal, sheet or menu open/closed |
| Preferences: theme, language, units | Selected tab or segment inside one screen |
| Workout in progress, because it continues while the user moves between screens | Search text and filters for one list |
| Active gym (when gym features start) | Expanded/collapsed row, show/hide password |
| | A countdown or animation used by one component |

Start local. Move state to Zustand only when question 8 is a "yes" **today**, not because it might be needed later. Skipping a prop is not a reason to make state global.

## 3. Avoid prop drilling

Passing a prop through **one or two** levels is normal. It becomes drilling when a component receives a prop **only to pass it on**. Fix it with the first option that works:

1. **Move the state down** to the component that uses it.
2. **Pass `children`**, so the middle component never sees the data.
   ```tsx
   // ❌ ProfileLayout and ProfileHeader only pass `user` along
   <ProfileLayout user={user} />

   // ✅
   <ProfileLayout header={<ProfileHeader><UserAvatar user={user} /></ProfileHeader>} />
   ```
3. **Backend data: call the query hook where it's used**, and pass only the ID. Components with the same query key share one cache entry.
   ```tsx
   // ✅ WorkoutSummary reads its own data
   <WorkoutSummary workoutId={workoutId} />
   ```
4. **Global state: read it with a selector where it's used.**
   ```tsx
   // ❌ <Screen theme={theme}> → <Card theme={theme}> → <Icon theme={theme} />
   // ✅ inside the component that needs it
   const weightUnit = usePreferencesStore((state) => state.weightUnit);
   ```
5. **Small Context**, for one group of nested components sharing state that isn't global (a multi-step form, a tab group). Keep the provider next to that group, not in `AppProviders`. Don't put fast-changing values in it.

## 4. Which components may read state

| Component | Props | Query hooks | Zustand |
| --- | --- | --- | --- |
| `shared/components/**` (`Button`, `Input`) | ✅ only | ❌ | ❌ |
| List rows | ✅ the item and callbacks | ❌ one query per row is slow | ⚠️ one simple selector, such as the weight unit |
| Other feature components | ✅ | ✅ when it avoids drilling | ✅ with a selector |
| Screens | ✅ route params | ✅ | ✅ with a selector |

A feature component that loads its own data also handles its own loading and error states.

## 5. Zustand rules

- One small store per domain. Never one big app store.
- Always use a selector. Never `const store = useXStore()`. Use `useShallow` when selecting several fields.
- Don't return a new object or array from a selector without `useShallow`. It can cause an endless re-render.
- Change state through named actions in the store (`setTheme`), not `setState` in components.
- Don't store calculated values. Calculate them in the selector or during render.
- Every store has `reset()`. Logout resets every store that holds user data.
- Persist only what must survive a restart. Changing the persisted shape needs a new `version` and a `migrate`.

## 6. Checklist

- [ ] State is as local as possible. Anything in Zustand passes question 8.
- [ ] No backend data, form fields, tokens or calculated values in Zustand or `useState`.
- [ ] No component takes a prop only to pass it on.
- [ ] Every Zustand read uses a selector. User stores reset on logout.
- [ ] Shared components use props only.
