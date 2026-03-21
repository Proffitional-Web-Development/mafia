import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { RoleCard } from "../RoleCard";
import type { PlayerRole } from "../RoleCard";

interface Props {
  role: PlayerRole;
  mafiaTeammates?: string[];
  onReady: () => void;
}

export function CardDistributionPhase({ role, mafiaTeammates, onReady }: Props) {
  const [flipped, setFlipped] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Role</Text>
      <Text style={styles.subtitle}>Tap the card to reveal</Text>

      <View style={styles.cardArea}>
        <RoleCard
          role={role}
          mafiaTeammates={mafiaTeammates}
          onFlipped={() => setFlipped(true)}
        />
      </View>

      {flipped && (
        <TouchableOpacity style={styles.readyButton} onPress={onReady} activeOpacity={0.8}>
          <Text style={styles.readyText}>I'm Ready</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.xl,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  cardArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  readyButton: {
    width: "100%",
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: spacing.xl,
    minHeight: 52,
    justifyContent: "center",
  },
  readyText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
});
