/** Temporary semantic tokens — refine when Google Stitch designs land. */
export const colors = {
  primary: "#164E3C",
  primaryForeground: "#FFFFFF",
  background: "#F7F8F3",
  surface: "#FFFFFF",
  foreground: "#18241E",
  muted: "#5C6B63",
  border: "#E2E8E4",
  success: "#2D7A4F",
  warning: "#C4841D",
  danger: "#C23B3B",
  info: "#2B6CB0",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const typography = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  base: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 22, lineHeight: 30 },
  "2xl": { fontSize: 28, lineHeight: 34 },
} as const;