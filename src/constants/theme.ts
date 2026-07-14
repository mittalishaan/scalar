import { DynamicColorIOS, Platform, type ColorValue } from "react-native";

export const palette = {
  accent: "#5263E8",
  accentSoft: "#E9EBFF",
  success: "#2C8B62",
  successSoft: "#E5F5EC",
  warning: "#A76516",
  yellow: "#D59A00",
  yellowSoft: "#FFF3C4",
  danger: "#C54045",
  dangerSoft: "#FBE9EA",
  white: "#FFFFFF",
  ink: "#14171D",
  muted: "#68707D",
  mutedSoft: "#EEF1F4",
  line: "#DDE1E7",
  canvas: "#F4F5F7",
  card: "#FFFFFF",
  darkCanvas: "#0D0F12",
  darkCard: "#171A1F",
  darkLine: "#2B3038",
  darkMuted: "#A2A9B4",
} as const;

export const dynamicColor = (light: string, dark: string): ColorValue =>
  Platform.OS === "ios" ? DynamicColorIOS({ light, dark }) : light;

export const colors = {
  background: dynamicColor(palette.canvas, palette.darkCanvas),
  surface: dynamicColor(palette.card, palette.darkCard),
  text: dynamicColor(palette.ink, palette.white),
  secondaryText: dynamicColor(palette.muted, palette.darkMuted),
  border: dynamicColor(palette.line, palette.darkLine),
  accent: palette.accent,
  accentSurface: dynamicColor(palette.accentSoft, "#252A54"),
  danger: palette.danger,
  dangerSurface: dynamicColor(palette.dangerSoft, "#4A2024"),
  success: palette.success,
  successSurface: dynamicColor(palette.successSoft, "#173A2B"),
  warning: palette.warning,
  yellow: palette.yellow,
  yellowSurface: dynamicColor(palette.yellowSoft, "#4B3C12"),
  mutedSurface: dynamicColor(palette.mutedSoft, "#292D34"),
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 48 };
export const radii = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
