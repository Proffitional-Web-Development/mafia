import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { VoteGrid } from "../VoteGrid";
import type { VoteCandidate } from "../VoteGrid";
import { WaitingView } from "./WaitingView";
import { PhaseTimer } from "../PhaseTimer";

interface Props {
  isMafia: boolean;
  candidates: VoteCandidate[]; // non-mafia alive players
  deadline?: number | null;
  onVote: (targetId: string | null, isSkip: boolean) => void;
  existingVoteId?: string | null;
  existingSkip?: boolean;
}

export function MafiaVotingPhase({ isMafia, candidates, deadline, onVote, existingVoteId, existingSkip }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(existingVoteId ?? null);
  const [skipped, setSkipped] = useState(existingSkip ?? false);
  const [confirmed, setConfirmed] = useState(existingVoteId != null || existingSkip === true);

  if (!isMafia) {
    return <WaitingView message="The Mafia is choosing their target..." />;
  }

  const handleVote = (id: string) => {
    if (confirmed) return;
    setSelectedId(id);
    setSkipped(false);
  };

  const handleSkip = () => {
    if (confirmed) return;
    setSkipped(true);
    setSelectedId(null);
  };

  const handleConfirm = () => {
    if (confirmed) return;
    setConfirmed(true);
    onVote(selectedId, skipped);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.mafiaLabel}>
          <Text style={styles.mafiaLabelText}>🔴 MAFIA VOTE</Text>
        </View>
        {deadline != null && <PhaseTimer deadline={deadline} />}
      </View>

      <Text style={styles.subtitle}>Choose your elimination target</Text>

      <View style={styles.gridArea}>
        <VoteGrid
          candidates={candidates}
          selectedId={selectedId}
          onVote={handleVote}
          onSkip={handleSkip}
          skipped={skipped}
          showVoteCounts
        />
      </View>

      {!confirmed ? (
        <TouchableOpacity
          style={[styles.confirmButton, !(selectedId || skipped) && styles.buttonDisabled]}
          onPress={handleConfirm}
          disabled={!(selectedId || skipped)}
          activeOpacity={0.8}
        >
          <Text style={styles.confirmText}>Confirm Elimination</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.confirmedBanner}>
          <Text style={styles.confirmedText}>✓ Vote submitted</Text>
        </View>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
  },
  mafiaLabel: {
    backgroundColor: "rgba(236,19,19,0.15)",
    borderWidth: 1,
    borderColor: "rgba(236,19,19,0.4)",
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  mafiaLabelText: {
    color: colors.mafia,
    fontSize: fontSize.sm,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.sm,
  },
  gridArea: {
    flex: 1,
  },
  confirmButton: {
    backgroundColor: colors.mafia,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginBottom: spacing.sm,
    minHeight: 52,
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  confirmText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  confirmedBanner: {
    paddingVertical: spacing.sm,
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  confirmedText: {
    color: colors.success,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
});
