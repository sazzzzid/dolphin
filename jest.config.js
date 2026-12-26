module.exports = {
  preset: 'jest-expo',
  // Helpers can lie next to the tests that use them.
  testMatch: ['**/*.test.ts?(x)'],
  setupFiles: ['<rootDir>/jest.env.js', 'react-native-gesture-handler/jestSetup'],
  moduleNameMapper: {
    // Jest can't load the package's default ES module build.
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    // Loads Reanimated's version without native code. Its own Jest resolver can't be used, because
    // pnpm's folder names make it match other packages too. The mocks are in jest.env.js.
    '^\\./initializers$': '<rootDir>/node_modules/react-native-reanimated/src/initializers.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@assets/(.*)$': '<rootDir>/assets/$1',
  },
};
