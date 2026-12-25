// Fixed values, so tests never depend on a developer's .env.local.
process.env.EXPO_PUBLIC_APP_ENV = 'development';
process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';

// The libraries' own mocks, because Jest has no native code. They are not paths in jest.config.js,
// because expo-router's test tools replace them with the same ones.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
