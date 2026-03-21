import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerCircle } from "../PlayerCircle";
import type { PlayerData } from "../PlayerCircle";

interface InvestigationRecord {
  playerId: string;
  playerName: string;
  faction: "mafia" | "citizens";
  round: number;
}

interface Props {
  players: PlayerData[]; // alive, non-self
  history?: InvestigationRecord[];
  onInvestigate: (targetId: string) => Promise<"mafia" | "citizens">;
}

export function SheikhAbility({ players, history = [], onInvestigate }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<{ faction: "mafia" | "citizens"; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleConfirm = async () => {
    if (!selectedId || done || loading) return;
    const target = players.find((p) => p.id === selectedId);
    if (!target) return;
    setLoading(true);
    const faction = await onInvestigate(selectedId);
    setResult({ faction, name: target.name });
    setDone(true);
    setLoading(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Investigate a Player</Text>
      <Text style={styles.subtitle}>Choose one player to reveal their faction</Text>

      {!done && (
        <>
          <PlayerCircle
            players={players}
            selectedPlayerId={selectedId}
            onPlayerPress={setSelectedId}
          />
          <TouchableOpacity
            style={[styles.confirmButton, (!selectedId || loading) && styles.buttonDisabled]}
            onPress={handleConfirm}
            disabled={!selectedId || loading}
            activeOpacity={0.8}
          >
            <Text style={styles.confirmText}>{loading ? "Investigating..." : "Investigate"}</Text>
          </TouchableOpacity>
        </>
      )}

      {result && (
        <View style={[styles.resultCard, { borderColor: result.faction === "mafia" ? colors.mafia : colors.citizens }]}>
          <Text style={styles.resultName}>{result.name}</Text>
          <View style={[styles.factionBadge, { backgroundColor: result.faction === "mafia" ? colors.mafia : colors.citizens }]}>
            <Text style={styles.factionText}>{result.faction === "mafia" ? "MAFIA" : "CITIZENS"}</Text>
          </View>
        </View>
      )}

      {history.length > 0 && (
        <View style={styles.historySection}>
          <Text style={styles.historyHeader}>Investigation Log</Text>
          {history.map((rec, i) => (
            <View key={i} style={styles.historyRow}>
              <Text style={styles.historyName}>{rec.playerName}</Text>
              <View style={[styles.historyBadge, { backgroundColor: rec.faction === "mafia" ? "rgba(236,19,19,0.2)" : "rgba(131,17,212,0.2)" }]}>
                <Text style={[styles.historyFaction, { color: rec.faction === "mafia" ? colors.mafia : colors.citizens }]}>
                  {rec.faction === "mafia" ? "MAFIA" : "CITIZEN"}
                </Text>
              </View>
              <Text style={styles.historyRound}>R{rec.round}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  title: {
    color: "#f59e0b",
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
    backgroundColor: "#f59e0b",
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
  confirmText: {
    color: "#000",
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  resultCard: {
    marginTop: spacing.lg,
    borderWidth: 2,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: "center",
    backgroundColor: colors.frostedBg,
  },
  resultName: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  factionBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  factionText: {
    color: colors.textPrimary,
    fontSize: fontSize.sm,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  historySection: {
    marginTop: spacing.xl,
  },
  historyHeader: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  historyName: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  historyBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  historyFaction: {
    fontSize: fontSize.xs,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  historyRound: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
});
