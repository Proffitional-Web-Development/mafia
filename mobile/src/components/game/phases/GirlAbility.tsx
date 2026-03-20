import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerCircle } from "../PlayerCircle";
import type { PlayerData } from "../PlayerCircle";

interface Props {
  players: PlayerData[]; // alive players including self
  onProtect: (targetId: string) => void;
}

export function GirlAbility({ players, onProtect }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    if (!selectedId || confirmed) return;
    setConfirmed(true);
    onProtect(selectedId);
  };

  const selectedName = players.find((p) => p.id === selectedId)?.name;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Protect a Player</Text>
      <Text style={styles.subtitle}>Choose one player to shield from elimination tonight</Text>

      {!confirmed && (
        <>
          <PlayerCircle
            players={players}
            selectedPlayerId={selectedId}
            onPlayerPress={setSelectedId}
          />
          <TouchableOpacity
            style={[styles.confirmButton, !selectedId && styles.buttonDisabled]}
            onPress={handleConfirm}
            disabled={!selectedId}
            activeOpacity={0.8}
          >
            <Text style={styles.confirmText}>Protect {selectedName ? selectedName : "..."}</Text>
          </TouchableOpacity>
        </>
      )}

      {confirmed && (
        <View style={styles.successCard}>
          <Text style={styles.successIcon}>🛡</Text>
          <Text style={styles.successText}>{selectedName} is protected tonight</Text>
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
  title: {
    color: "#ec4899",
    fontSize: fontSize.xl,
    fontWeight: "800",
    marginTop: spacing.md,
    textAlign: "center",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: "center",
    marginVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  confirmButton: {
    backgroundColor: "#ec4899",
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.xl,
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
  successCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  successIcon: {
    fontSize: 60,
  },
  successText: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "700",
    textAlign: "center",
  },
});
