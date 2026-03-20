import { View, Text, StyleSheet, Pressable } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export function HomeScreen({ navigation }: Props) {
  return (
    <View style={[commonStyles.screen, styles.container]}>
      <Text style={styles.title}>MAFIA</Text>
      <Text style={styles.subtitle}>The Party Game</Text>
      <View style={styles.buttons}>
        <Pressable style={styles.button}>
          <Text style={styles.buttonText}>Create Game</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.secondaryButton]}>
          <Text style={styles.buttonText}>Join Game</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: "center", alignItems: "center", padding: spacing.lg },
  title: { color: colors.textPrimary, fontSize: 48, fontWeight: "bold", letterSpacing: 4 },
  subtitle: { color: colors.textSecondary, fontSize: fontSize.md, marginTop: spacing.sm, marginBottom: spacing.xxl },
  buttons: { width: "80%", gap: spacing.md },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.primary,
  },
  buttonText: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "600" },
});
