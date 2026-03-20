import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PlayerAvatar } from "../PlayerAvatar";
import { colors, fontSize, spacing } from "../../theme";

export interface VoteCandidate {
  id: string;
  name: string;
  avatarUrl?: string | null;
  voteCount?: number;
}

interface Props {
  candidates: VoteCandidate[];
  selectedId?: string | null;
  onVote: (playerId: string) => void;
  onSkip?: () => void;
  skipped?: boolean;
  showVoteCounts?: boolean;
}

export function VoteGrid({ candidates, selectedId, onVote, onSkip, skipped, showVoteCounts }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.grid}>
        {candidates.map((c) => {
          const isSelected = selectedId === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => onVote(c.id)}
              activeOpacity={0.75}
              accessibilityLabel={`Vote for ${c.name}`}
            >
              <View style={styles.avatarWrap}>
                <PlayerAvatar name={c.name} avatarUrl={c.avatarUrl} size={48} />
                {showVoteCounts && c.voteCount != null && c.voteCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{c.voteCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.name, isSelected && styles.nameSelected]} numberOfLines={1}>
                {c.name}
              </Text>
              {isSelected && <View style={styles.checkDot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {onSkip && (
        <TouchableOpacity
          style={[styles.skipButton, skipped && styles.skipButtonActive]}
          onPress={onSkip}
          activeOpacity={0.75}
        >
          <Text style={[styles.skipText, skipped && styles.skipTextActive]}>
            {skipped ? "✓ Vote Skipped" : "Skip Vote"}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing.lg,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
    justifyContent: "center",
  },
  card: {
    alignItems: "center",
    backgroundColor: colors.frostedBg,
    borderWidth: 1.5,
    borderColor: colors.frostedBorder,
    borderRadius: 14,
    padding: spacing.sm,
    width: 90,
    minHeight: 44,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: "rgba(131,17,212,0.15)",
  },
  avatarWrap: {
    position: "relative",
    marginBottom: spacing.xs,
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: colors.mafia,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: "800",
  },
  name: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    textAlign: "center",
    maxWidth: 74,
  },
  nameSelected: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
  checkDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: spacing.xs,
  },
  skipButton: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.frostedBg,
    minHeight: 44,
    justifyContent: "center",
  },
  skipButtonActive: {
    borderColor: colors.success,
    backgroundColor: "rgba(34,197,94,0.08)",
  },
  skipText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  skipTextActive: {
    color: colors.success,
  },
});
