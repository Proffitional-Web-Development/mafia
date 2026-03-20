import { View, Text, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { commonStyles } from "../lib/styles";
import { colors, fontSize } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Game">;

export function GameScreen({ route }: Props) {
  return (
    <View style={[commonStyles.screen, styles.center]}>
      <Text style={styles.text}>Game Screen</Text>
      <Text style={styles.sub}>gameId: {route.params.gameId}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: "center", alignItems: "center" },
  text: { color: colors.textPrimary, fontSize: fontSize.xl, fontWeight: "700" },
  sub: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 8 },
});
