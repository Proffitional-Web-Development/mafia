import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "../../theme";
import { PhaseTimer } from "./PhaseTimer";

export type GamePhase =
  | "lobby"
  | "cardDistribution"
  | "discussion"
  | "publicVoting"
  | "abilityPhase"
  | "mafiaVoting"
  | "resolution"
  | "endCheck"
  | "finished";

const PHASE_LABELS: Record<GamePhase, string> = {
  lobby: "Lobby",
  cardDistribution: "Card Distribution",
  discussion: "Discussion",
  publicVoting: "Public Voting",
  abilityPhase: "Ability Phase",
  mafiaVoting: "Mafia Voting",
  resolution: "Resolution",
  endCheck: "End Check",
  finished: "Game Over",
};

const PHASE_DOT_COLOR: Record<GamePhase, string> = {
  lobby: colors.textMuted,
  cardDistribution: colors.citizens,
  discussion: colors.success,
  publicVoting: "#f59e0b",
  abilityPhase: "#a78bfa",
  mafiaVoting: colors.mafia,
  resolution: "#f97316",
  endCheck: colors.textMuted,
  finished: colors.textMuted,
};

const PHASE_BG_TINT: Record<GamePhase, string> = {
  lobby: "transparent",
  cardDistribution: "rgba(131,17,212,0.08)",
  discussion: "rgba(34,197,94,0.06)",
  publicVoting: "rgba(245,158,11,0.08)",
  abilityPhase: "rgba(167,139,250,0.08)",
  mafiaVoting: "rgba(236,19,19,0.10)",
  resolution: "rgba(249,115,22,0.10)",
  endCheck: "transparent",
  finished: "rgba(255,255,255,0.04)",
};

interface Props {
  phase: GamePhase;
  deadline?: number | null;
  round?: number;
}

export function PhaseHeader({ phase, deadline, round }: Props) {
  const dotColor = PHASE_DOT_COLOR[phase];
  const bgTint = PHASE_BG_TINT[phase];

  return (
    <View style={[styles.container, { backgroundColor: bgTint }]}>
      <View style={styles.left}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text style={styles.phaseLabel}>{PHASE_LABELS[phase]}</Text>
        {round != null && round > 0 && (
          <View style={styles.roundBadge}>
            <Text style={styles.roundText}>R{round}</Text>
          </View>
        )}
      </View>
      {deadline != null && <PhaseTimer deadline={deadline} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  phaseLabel: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  roundBadge: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 8,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  roundText: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: "600",
  },
});
