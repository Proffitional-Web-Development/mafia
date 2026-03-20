import { StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  frostedCard: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 16,
    padding: spacing.md,
  },
});
