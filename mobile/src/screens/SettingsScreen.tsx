import { View, Text, StyleSheet } from "react-native";
import { commonStyles } from "../lib/styles";
import { colors, fontSize } from "../theme";

export function SettingsScreen() {
  return (
    <View style={[commonStyles.screen, styles.center]}>
      <Text style={styles.text}>Settings</Text>
      <Text style={styles.sub}>Coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: "center", alignItems: "center" },
  text: { color: colors.textPrimary, fontSize: fontSize.xl, fontWeight: "700" },
  sub: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 8 },
});
