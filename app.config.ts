import type { ExpoConfig } from 'expo/config';

const config = {
  name: 'FitMyFeat',
  slug: 'fitmyfeat',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'fitmyfeat',
  userInterfaceStyle: 'automatic',
  // Behind the app while it loads. The default is white, which flashes after the splash screen.
  backgroundColor: '#0D0F10',
  ios: {
    bundleIdentifier: 'com.fitmyfeat.app',
    icon: './assets/expo.icon',
  },
  android: {
    package: 'com.fitmyfeat.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'server',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-font',
      {
        // One family with several weights, so `font-semibold` and `font-bold` pick the right file.
        // iOS reads the same names from the files.
        android: {
          fonts: [
            {
              fontFamily: 'Inter',
              fontDefinitions: [
                { path: './assets/fonts/Inter-Regular.ttf', weight: 400 },
                { path: './assets/fonts/Inter-SemiBold.ttf', weight: 600 },
              ],
            },
            {
              fontFamily: 'Barlow Condensed',
              fontDefinitions: [
                { path: './assets/fonts/BarlowCondensed-SemiBold.ttf', weight: 600 },
                { path: './assets/fonts/BarlowCondensed-Bold.ttf', weight: 700 },
              ],
            },
          ],
        },
        ios: {
          fonts: [
            './assets/fonts/Inter-Regular.ttf',
            './assets/fonts/Inter-SemiBold.ttf',
            './assets/fonts/BarlowCondensed-SemiBold.ttf',
            './assets/fonts/BarlowCondensed-Bold.ttf',
          ],
        },
      },
    ],
    [
      'expo-splash-screen',
      {
        // The same colour, logo and size as the launch screen, so one turns into the other.
        backgroundColor: '#0D0F10',
        image: './assets/images/logo.png',
        imageWidth: 176,
      },
    ],
    'expo-image',
    // Lists the app's languages in the phone's settings. Add a language here with its catalog.
    ['expo-localization', { supportedLocales: ['en'] }],
    'expo-secure-store',
    'expo-sqlite',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
} satisfies ExpoConfig;

export default config;
