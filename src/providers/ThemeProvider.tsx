import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { View } from "react-native";

import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useColorScheme, vars } from "nativewind";

import {
  usePreferencesStore,
  type ThemePreference,
} from "@/features/preferences";
import {
  DEFAULT_THEME,
  THEME_NAMES,
  ThemeContext,
  themes,
  toCssVars,
  type ThemeName,
} from "@/shared/theme";

function resolveThemeName(
  preference: ThemePreference,
  colorScheme: "light" | "dark" | undefined,
): ThemeName {
  if (preference !== "system") {
    return preference;
  }

  if (colorScheme === "light") {
    return "light";
  }

  return DEFAULT_THEME;
}

function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

const themeVars = Object.fromEntries(
  THEME_NAMES.map((name) => [name, vars(toCssVars(themes[name].colors))]),
) as Record<ThemeName, ReturnType<typeof vars>>;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = usePreferencesStore((s) => s.theme);
  const { colorScheme, setColorScheme } = useColorScheme();
  const isClient = useIsClient();
  const resolvedPreference = isClient ? preference : DEFAULT_THEME;

  useEffect(() => {
    setColorScheme(
      preference === "system" ? "system" : themes[preference].colorScheme,
    );
  }, [preference, setColorScheme]);

  const themeName = resolveThemeName(resolvedPreference, colorScheme);
  const theme = themes[themeName];

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.background);
  }, [theme.colors.background]);

  const value = useMemo(
    () => ({ themeName, colorScheme: theme.colorScheme, colors: theme.colors }),
    [themeName, theme],
  );

  return (
    <ThemeContext value={value}>
      <StatusBar style={theme.colorScheme === "dark" ? "light" : "dark"} />
      <View style={themeVars[themeName]} className="flex-1 bg-background">
        {children}
      </View>
    </ThemeContext>
  );
}
