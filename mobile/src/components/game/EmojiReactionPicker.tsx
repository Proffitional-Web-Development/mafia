import { useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, spacing } from "../../theme";

const EMOJIS = ["😂", "😱", "🤔", "👏", "💀", "🔥"];

interface Props {
  onReact: (emoji: string) => void;
}

export function EmojiReactionPicker({ onReact }: Props) {
  const scales = useRef(EMOJIS.map(() => new Animated.Value(1))).current;

  const handlePress = (emoji: string, index: number) => {
    Animated.sequence([
      Animated.spring(scales[index], { toValue: 1.5, useNativeDriver: true, speed: 40 }),
      Animated.spring(scales[index], { toValue: 1, useNativeDriver: true, speed: 20 }),
    ]).start();
    onReact(emoji);
  };

  return (
    <View style={styles.row}>
      {EMOJIS.map((emoji, i) => (
        <TouchableOpacity
          key={emoji}
          onPress={() => handlePress(emoji, i)}
          activeOpacity={0.7}
          style={styles.emojiButton}
        >
          <Animated.Text style={[styles.emoji, { transform: [{ scale: scales[i] }] }]}>
            {emoji}
          </Animated.Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.frostedBg,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    alignSelf: "center",
    marginTop: spacing.sm,
  },
  emojiButton: {
    padding: spacing.xs,
    minWidth: 40,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    fontSize: 26,
  },
});
