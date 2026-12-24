const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

const basePatterns = [
  {
    group: ['../../*', '!../../global.css'],
    message: 'Use the @/ alias to leave the current feature or layer.',
  },
  { group: ['@/features/*/*'], message: 'Import from the feature root (@/features/<name>) only.' },
  { group: ['src/*'], message: 'Use @/ instead of src/.' },
];

// A later no-restricted-imports replaces an earlier one, so every layer repeats the base patterns.
const restrictImports = (...group) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: group.length
        ? [...basePatterns, { group, message: 'This layer may not import that layer.' }]
        : basePatterns,
    },
  ],
});

module.exports = [
  {
    ignores: ['node_modules/', '.expo/', 'dist/', 'ios/', 'android/', 'coverage/', '.claude-flow/'],
  },
  ...expoConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      ...restrictImports(),
      'import/no-cycle': 'error',
      // False alarm on the standard axios.create / axios.isAxiosError style.
      'import/no-named-as-default-member': 'off',
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/shared/**'],
    rules: restrictImports('@/features', '@/core', '@/providers', '@/app'),
  },
  {
    files: ['src/core/**'],
    rules: restrictImports('@/features', '@/providers', '@/app', '@/shared/components'),
  },
  { files: ['src/features/**'], rules: restrictImports('@/providers', '@/app') },
  {
    // Backend data reaches the UI only through a hook.
    files: ['src/features/*/components/**', 'src/features/*/screens/**'],
    rules: restrictImports('@/providers', '@/app', '@/core/api', '../fetchers/*'),
  },
  {
    files: ['src/features/*/fetchers/**'],
    rules: restrictImports(
      '@/providers',
      '@/app',
      'react',
      'react-native',
      '@tanstack/*',
      '../hooks/*',
    ),
  },
  {
    files: ['jest.env.js', '**/__tests__/**'],
    languageOptions: { globals: { jest: 'readonly' } },
  },
  prettierConfig,
];
