import { Share, Pressable, Text, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";

interface Props {
  roomCode: string;
}

export function ShareButton({ roomCode }: Props) {
  const handleShare = async () => {
    await Share.share({
      message: `Join my Mafia game! Room code: ${roomCode}\n\nOpen in app: mafia://join/${roomCode}`,
    });
  };

  return (
    <Pressable style={styles.button} onPress={handleShare}>
      <Text style={styles.text}>Share Invite</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    alignItems: "center",
  },
  text: { color: colors.textPrimary, fontSize: fontSize.sm },
});
