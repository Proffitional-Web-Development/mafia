import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerCircle } from "../PlayerCircle";
import type { PlayerData } from "../PlayerCircle";
import { PhaseTimer } from "../PhaseTimer";

interface Props {
  players: PlayerData[]; // alive, non-self
  onRevenge: (targetId: string) => void;
  onSkipRevenge: () => void;
  deadline?: number | null;
}

export function BoyRevenge({ players, onRevenge, onSkipRevenge, deadline }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    if (!selectedId || confirmed) return;
    setConfirmed(true);
    onRevenge(selectedId);
  };

  const selectedName = players.find((p) => p.id === selectedId)?.name;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>⚔️ Last Revenge</Text>
        {deadline != null && <PhaseTimer deadline={deadline} />}
      </View>
      <Text style={styles.subtitle}>Choose your revenge target!</Text>

      {!confirmed ? (
        <>
          <PlayerCircle
            players={players}
            selectedPlayerId={selectedId}
            onPlayerPress={setSelectedId}
          />
          <TouchableOpacity
            style={[styles.revengeButton, !selectedId && styles.buttonDisabled]}
            onPress={handleConfirm}
            disabled={!selectedId}
            activeOpacity={0.8}
          >
            <Text style={styles.revengeText}>Take {selectedName ? selectedName : "..."} with me</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.skipButton} onPress={onSkipRevenge} activeOpacity={0.8}>
            <Text style={styles.skipText}>Skip revenge</Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={styles.confirmedArea}>
          <Text style={styles.confirmedText}>💀 {selectedName} will join you</Text>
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
  title: {
    color: "#3b82f6",
    fontSize: fontSize.xl,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  revengeButton: {
    backgroundColor: "#3b82f6",
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.md,
    minHeight: 52,
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  revengeText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  skipButton: {
    paddingVertical: spacing.sm,
    alignItems: "center",
    marginTop: spacing.sm,
    minHeight: 44,
    justifyContent: "center",
  },
  skipText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  confirmedArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmedText: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "700",
  },
});
