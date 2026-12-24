export type ThemeName = "neon" | "light" | "midnight" | "crimson";
export type Hex = `#${string}`;

export type ThemeColors = {
  primary: Hex;
  primaryForeground: Hex;
  primarySubtle: Hex;
  background: Hex;
  backgroundSecondary: Hex;
  surface: Hex;
  surfaceElevated: Hex;
  surfaceMuted: Hex;
  foreground: Hex;
  foregroundSecondary: Hex;
  muted: Hex;
  foregroundInverse: Hex;
  border: Hex;
  borderStrong: Hex;
  borderSubtle: Hex;
  success: Hex;
  warning: Hex;
  destructive: Hex;
  info: Hex;
  overlay: Hex;
};

export type Theme = {
  label: string;
  colorScheme: "light" | "dark";
  colors: ThemeColors;
};

export const DEFAULT_THEME: ThemeName = "neon";

export const themes = {
  neon: {
    label: "Neon",
    colorScheme: "dark",
    colors: {
      primary: "#CCFF3D",
      primaryForeground: "#0D0F10",
      primarySubtle: "#252E11",
      background: "#0D0F10",
      backgroundSecondary: "#171A1C",
      surface: "#171A1C",
      surfaceElevated: "#202427",
      surfaceMuted: "#1B1F21",
      foreground: "#F5F5F0",
      foregroundSecondary: "#92999B",
      muted: "#6B7477",
      foregroundInverse: "#0D0F10",
      border: "#292E30",
      borderStrong: "#41484A",
      borderSubtle: "#202426",
      success: "#22C55E",
      warning: "#F59E0B",
      destructive: "#F04452",
      info: "#38BDF8",
      overlay: "#000000",
    },
  },
  light: {
    label: "Light",
    colorScheme: "light",
    colors: {
      primary: "#A3D900",
      primaryForeground: "#172033",
      primarySubtle: "#F1FAD6",
      background: "#F8FAFC",
      backgroundSecondary: "#F1F5F9",
      surface: "#FFFFFF",
      surfaceElevated: "#FFFFFF",
      surfaceMuted: "#F1F5F9",
      foreground: "#172033",
      foregroundSecondary: "#64748B",
      muted: "#94A3B8",
      foregroundInverse: "#F8FAFC",
      border: "#E2E8F0",
      borderStrong: "#CBD5E1",
      borderSubtle: "#F1F5F9",
      success: "#16A34A",
      warning: "#B45309",
      destructive: "#DC2626",
      info: "#0284C7",
      overlay: "#000000",
    },
  },
  midnight: {
    label: "Midnight",
    colorScheme: "dark",
    colors: {
      primary: "#38BDF8",
      primaryForeground: "#101827",
      primarySubtle: "#0C2A3D",
      background: "#101827",
      backgroundSecondary: "#182335",
      surface: "#1E293B",
      surfaceElevated: "#263348",
      surfaceMuted: "#1A2436",
      foreground: "#F1F5F9",
      foregroundSecondary: "#94A3B8",
      muted: "#6B7A90",
      foregroundInverse: "#101827",
      border: "#334155",
      borderStrong: "#475569",
      borderSubtle: "#243045",
      success: "#22C55E",
      warning: "#F59E0B",
      destructive: "#F04452",
      info: "#60A5FA",
      overlay: "#000000",
    },
  },
  crimson: {
    label: "Crimson",
    colorScheme: "dark",
    colors: {
      primary: "#F04452",
      primaryForeground: "#171012",
      primarySubtle: "#3A1A20",
      background: "#171012",
      backgroundSecondary: "#22181B",
      surface: "#261C1F",
      surfaceElevated: "#312428",
      surfaceMuted: "#2A1F22",
      foreground: "#FAF5F6",
      foregroundSecondary: "#B0A0A2",
      muted: "#7F6E71",
      foregroundInverse: "#171012",
      border: "#412D32",
      borderStrong: "#5A4046",
      borderSubtle: "#2E2125",
      success: "#22C55E",
      warning: "#F59E0B",
      destructive: "#FF7A85",
      info: "#38BDF8",
      overlay: "#000000",
    },
  },
} as const satisfies Record<ThemeName, Theme>;

export const THEME_NAMES = Object.keys(themes) as ThemeName[];
export const TOKEN_NAMES = Object.keys(
  themes[DEFAULT_THEME].colors,
) as (keyof ThemeColors)[];

const toKebab = (value: string) =>
  value.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

export const tokenClassName = (token: keyof ThemeColors) => toKebab(token);
export const cssVarName = (token: keyof ThemeColors) =>
  `--color-${toKebab(token)}`;

export const hexToRgbTriplet = (hex: Hex) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
};

export const toCssVars = (colors: ThemeColors): Record<string, string> =>
  Object.fromEntries(
    TOKEN_NAMES.map((token) => [
      cssVarName(token),
      hexToRgbTriplet(colors[token]),
    ]),
  );
