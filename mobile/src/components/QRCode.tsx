import { View, Text, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";

interface Props {
  value: string;
  size?: number;
}

// TODO: Replace with react-native-qrcode-svg when native build is available
export function QRCodeView({ value, size = 200 }: Props) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Text style={styles.text}>QR Code</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: { color: colors.textMuted, fontSize: fontSize.sm },
  value: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: spacing.xs },
});
