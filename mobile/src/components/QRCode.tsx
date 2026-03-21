import { View, StyleSheet } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { colors } from "../theme";

interface Props {
  value: string;
  size?: number;
}

export function QRCodeView({ value, size = 200 }: Props) {
  return (
    <View style={[styles.container, { width: size + 24, height: size + 24 }]}>
      <QRCode
        value={value}
        size={size}
        backgroundColor={colors.surface}
        color={colors.textPrimary}
      />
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
});
