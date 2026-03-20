import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { colors, fontSize } from "../../theme";

interface Props {
  deadline: number; // unix ms timestamp
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function PhaseTimer({ deadline }: Props) {
  const [remaining, setRemaining] = useState(() => deadline - Date.now());
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const isLow = remaining < 30_000;

  useEffect(() => {
    const id = setInterval(() => {
      const left = deadline - Date.now();
      setRemaining(left);
      if (left <= 0) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
  }, [deadline]);

  useEffect(() => {
    if (!isLow) {
      pulseAnim.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [isLow, pulseAnim]);

  return (
    <Animated.Text style={[styles.timer, isLow && styles.timerLow, { opacity: isLow ? pulseAnim : 1 }]}>
      {formatTime(remaining)}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  timer: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  timerLow: {
    color: colors.error,
    fontWeight: "700",
  },
});
