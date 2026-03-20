import { Platform } from "react-native";

export const fonts = {
  regular: Platform.select({ ios: "System", android: "Roboto" })!,
  bold: Platform.select({ ios: "System", android: "Roboto" })!,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;
