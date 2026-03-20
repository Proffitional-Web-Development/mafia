import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { VoteGrid } from "../VoteGrid";
import type { VoteCandidate } from "../VoteGrid";
import { PhaseTimer } from "../PhaseTimer";
import { EmojiReactionPicker } from "../EmojiReactionPicker";
import { EmojiReactionBadge } from "../EmojiReactionBadge";

interface Props {
  candidates: VoteCandidate[];
  deadline?: number | null;
  isOwner?: boolean;
  isRunoff?: boolean;
  onConfirmVote: (targetId: string | null, isSkip: boolean) => void;
  onConfirmResults?: () => void;
  existingVoteId?: string | null;
  existingSkip?: boolean;
  onReact?: (emoji: string, targetId?: string) => void;
}

export function PublicVotingPhase({
  candidates,
  deadline,
  isOwner,
  isRunoff,
  onConfirmVote,
  onConfirmResults,
  existingVoteId,
  existingSkip,
  onReact,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(existingVoteId ?? null);
  const [skipped, setSkipped] = useState(existingSkip ?? false);
  const [confirmed, setConfirmed] = useState(existingVoteId != null || existingSkip === true);
  const [activeReaction, setActiveReaction] = useState<string | null>(null);

  const handleReact = (emoji: string) => {
    setActiveReaction(emoji);
    onReact?.(emoji, selectedId ?? undefined);
  };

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
    onConfirmVote(selectedId, skipped);
  };

  const canConfirm = selectedId != null || skipped;

  return (
    <View style={styles.container}>
      {isRunoff && (
        <View style={styles.runoffBanner}>
          <Text style={styles.runoffText}>RUNOFF VOTE — Tied candidates only</Text>
        </View>
      )}

      <View style={styles.timerRow}>
        <Text style={styles.label}>Vote to eliminate</Text>
        {deadline != null && <PhaseTimer deadline={deadline} />}
      </View>

      <View style={styles.gridArea}>
        <VoteGrid
          candidates={candidates}
          selectedId={confirmed ? (skipped ? null : selectedId) : selectedId}
          onVote={handleVote}
          onSkip={handleSkip}
          skipped={skipped}
          showVoteCounts
        />
      </View>

      {!confirmed && (
        <TouchableOpacity
          style={[styles.confirmButton, !canConfirm && styles.confirmButtonDisabled]}
          onPress={handleConfirm}
          disabled={!canConfirm}
          activeOpacity={0.8}
        >
          <Text style={styles.confirmText}>Confirm Vote</Text>
        </TouchableOpacity>
      )}

      {confirmed && (
        <View style={styles.confirmedBanner}>
          <Text style={styles.confirmedText}>✓ Vote submitted</Text>
        </View>
      )}

      {isOwner && onConfirmResults && (
        <TouchableOpacity style={styles.ownerButton} onPress={onConfirmResults} activeOpacity={0.8}>
          <Text style={styles.ownerButtonText}>Confirm Voting Results</Text>
        </TouchableOpacity>
      )}

      <View style={styles.reactionWrap}>
        {activeReaction && (
          <EmojiReactionBadge
            emoji={activeReaction}
            onDismiss={() => setActiveReaction(null)}
          />
        )}
        <EmojiReactionPicker onReact={handleReact} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  runoffBanner: {
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.4)",
    borderRadius: 10,
    paddingVertical: spacing.xs,
    marginTop: spacing.sm,
    alignItems: "center",
  },
  runoffText: {
    color: "#f59e0b",
    fontSize: fontSize.sm,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  gridArea: {
    flex: 1,
  },
  confirmButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginBottom: spacing.sm,
    minHeight: 52,
    justifyContent: "center",
  },
  confirmButtonDisabled: {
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
  ownerButton: {
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.5)",
    borderRadius: 12,
    paddingVertical: spacing.sm + 2,
    alignItems: "center",
    marginBottom: spacing.lg,
    minHeight: 44,
    justifyContent: "center",
  },
  ownerButtonText: {
    color: "#f59e0b",
    fontSize: fontSize.sm,
    fontWeight: "700",
  },
  reactionWrap: {
    alignItems: "center",
    marginBottom: spacing.sm,
    position: "relative",
  },
});
