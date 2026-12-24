---
description: Absolute import (@/ alias) conventions and configuration
globs: **/*.{ts,tsx}
alwaysApply: true
---

# Absolute Imports

## Alias

- Use one alias, `@/`, which maps to `src/`. Don't add extra aliases (`@features`, `@components`). Assets get one alias: `@assets/`.
- TypeScript 6 deprecates `baseUrl`, so configure aliases with `paths` alone:
  ```jsonc
  // tsconfig.json
  {
    "extends": "expo/tsconfig.base",
    "compilerOptions": {
      "strict": true,
      "paths": {
        "@/*": ["./src/*"],
        "@assets/*": ["./assets/*"],
      },
    },
    "include": [
      "**/*.ts",
      "**/*.tsx",
      ".expo/types/**/*.ts",
      "expo-env.d.ts",
      "nativewind-env.d.ts",
    ],
  }
  ```
- Expo's Metro reads `tsconfig` paths natively. Don't add `babel-plugin-module-resolver`. After changing `paths`, restart with `npx expo start --clear`.
- Jest needs the same mapping:
  ```js
  // jest.config.js
  module.exports = {
    preset: "jest-expo",
    moduleNameMapper: {
      "^@/(.*)$": "<rootDir>/src/$1",
      "^@assets/(.*)$": "<rootDir>/assets/$1",
    },
  };
  ```

## When to use which

| Import target                                 | Style                    | Example                                                   |
| --------------------------------------------- | ------------------------ | --------------------------------------------------------- |
| Another layer (`core`, `shared`, `providers`) | `@/`                     | `import { Button } from '@/shared/components/ui'`         |
| Another feature                               | `@/` + feature root only | `import { useSession } from '@/features/auth'`            |
| Same feature                                  | Relative                 | `import { WorkoutCard } from '../components/WorkoutCard'` |
| Same folder                                   | Relative                 | `import { styles } from './styles'`                       |
| Assets                                        | `@assets/`               | `require('@assets/images/logo.png')`                      |

```ts
// ❌ BAD
import { Button } from "../../../shared/components/ui/Button"; // relative across layers
import { useSession } from "@/features/auth/hooks/useSession"; // deep import into another feature
import { WorkoutCard } from "@/features/workouts/components/WorkoutCard"; // own feature via alias (cycle risk)

// ✅ GOOD
import { Button } from "@/shared/components/ui";
import { useSession } from "@/features/auth";
import { WorkoutCard } from "../components/WorkoutCard";
```

- Never use relative imports that leave the current feature or layer.
- Never import your own feature through `@/features/<self>`. It goes through your own barrel and causes circular imports.
- Use `import type { X }` for type-only imports.

## Import order

Separate these groups with one blank line, in this order:

1. `react`, `react-native`
2. External packages (`expo-*`, `@tanstack/*`, `zod`…)
3. Internal absolute: `@/core` → `@/shared` → `@/features` → `@assets`
4. Relative (`../`, `./`)
5. Type-only imports

## Enforcement (ESLint flat config)

```js
// eslint.config.js (excerpt)
rules: {
  'import/no-cycle': 'error',
  'no-restricted-imports': ['error', {
    patterns: [
      { group: ['../../*'], message: 'Use the @/ alias instead of deep relative imports.' },
      { group: ['@/features/*/*'], message: 'Import from the feature root (@/features/<name>) only.' },
      { group: ['src/*'], message: 'Use @/ instead of src/.' },
    ],
  }],
},
// Layer guards
overrides: [
  { files: ['src/shared/**'], rules: { 'no-restricted-imports': ['error', { patterns: ['@/features/*', '@/core/*', '@/providers/*', '@/app/*'] }] } },
  { files: ['src/core/**'],   rules: { 'no-restricted-imports': ['error', { patterns: ['@/features/*', '@/providers/*', '@/app/*', '@/shared/components/*'] }] } },
  { files: ['src/features/**'], rules: { 'no-restricted-imports': ['error', { patterns: ['@/providers/*', '@/app/*'] }] } },
]
```
