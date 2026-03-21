import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerCircle } from "../PlayerCircle";
import type { PlayerData } from "../PlayerCircle";
import { PhaseTimer } from "../PhaseTimer";

interface Props {
  players: PlayerData[];
  deadline?: number | null;
  isOwner?: boolean;
  onSkipDiscussion?: () => void;
}

export function DiscussionPhase({ players, deadline, isOwner, onSkipDiscussion }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {deadline != null ? (
          <View style={styles.timerRow}>
            <Text style={styles.timerLabel}>Time remaining</Text>
            <PhaseTimer deadline={deadline} />
          </View>
        ) : (
          <Text style={styles.freeDiscussion}>Open Discussion</Text>
        )}
      </View>

      <View style={styles.voicePlaceholder}>
        <Text style={styles.voicePlaceholderText}>🎙 Voice chat indicators</Text>
      </View>

      <View style={styles.circleArea}>
        <PlayerCircle players={players} />
      </View>

      {isOwner && onSkipDiscussion && (
        <TouchableOpacity style={styles.skipButton} onPress={onSkipDiscussion} activeOpacity={0.8}>
          <Text style={styles.skipText}>Skip Discussion →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  header: {
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  timerLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  freeDiscussion: {
    color: colors.success,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  voicePlaceholder: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    alignItems: "center",
    marginBottom: spacing.md,
  },
  voicePlaceholderText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  circleArea: {
    flex: 1,
  },
  skipButton: {
    paddingVertical: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    marginBottom: spacing.lg,
    minHeight: 44,
    justifyContent: "center",
  },
  skipText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
});
