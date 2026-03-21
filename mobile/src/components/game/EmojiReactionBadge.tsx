import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";

interface Props {
  emoji: string;
  onDismiss?: () => void;
}

export function EmojiReactionBadge({ emoji, onDismiss }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2400),
      Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => onDismiss?.());

    Animated.timing(translateY, { toValue: -12, duration: 2800, useNativeDriver: true }).start();
  }, []);

  return (
    <Animated.View style={[styles.badge, { opacity, transform: [{ translateY }] }]}>
      <Text style={styles.emoji}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -18,
    left: "50%",
    marginLeft: -16,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 16,
    padding: 4,
    zIndex: 10,
  },
  emoji: {
    fontSize: 20,
  },
});
