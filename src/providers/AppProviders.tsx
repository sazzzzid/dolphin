import type { ReactElement, ReactNode } from 'react';
import { useEffect } from 'react';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/core/i18n';
import { bindQueryFocusManager, queryClient } from '@/core/query';
import { GestureHandlerRootView } from '@/shared/theme/interop';
import { useTheme } from '@/shared/theme';

import { ThemeProvider } from './ThemeProvider';

type AppProvidersProps = {
  children: ReactNode;
};

function NavigationTheme({ children }: { children: ReactNode }): ReactElement {
  const { colorScheme, colors } = useTheme();
  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;
  // Without our colours, the router's own background shows for a moment between two screens.
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.foreground,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return <NavigationThemeProvider value={theme}>{children}</NavigationThemeProvider>;
}

export function AppProviders({ children }: AppProvidersProps): ReactElement {
  useEffect(() => bindQueryFocusManager(), []);

  return (
    <GestureHandlerRootView className="flex-1">
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <NavigationTheme>
              <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
            </NavigationTheme>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
