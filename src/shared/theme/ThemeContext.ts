import { createContext, useContext } from "react";

import {
    DEFAULT_THEME,
    themes,
    type ThemeColors,
    type ThemeName,
} from "./themes";

export type ThemeContextValue = {
  themeName: ThemeName;
  colorScheme: "light" | "dark";
  colors: ThemeColors;
};

export const ThemeContext = createContext<ThemeContextValue>({
  themeName: DEFAULT_THEME,
  colorScheme: themes[DEFAULT_THEME].colorScheme,
  colors: themes[DEFAULT_THEME].colors,
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
