// PrivatePeekScreen — pass-the-phone role reveal.
// Shown during card distribution so each player can privately view their role.

import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";
import { RoleCard } from "../components/game/RoleCard";
import type { PlayerRole } from "@mafia/engine";

interface Props {
  playerName: string;
  role: PlayerRole;
  mafiaTeammates?: string[];
  onDone: () => void;
}

export function PrivatePeekScreen({ playerName, role, mafiaTeammates, onDone }: Props) {
  const [revealed, setRevealed] = useState(false);

  const handleDone = () => {
    setRevealed(false);
    onDone();
  };

  return (
    <View style={styles.container}>
      {!revealed ? (
        <>
          <Text style={styles.passText}>Pass to</Text>
          <Text style={styles.playerName}>{playerName}</Text>
          <Pressable
            style={styles.peekButton}
            onPress={() => setRevealed(true)}
            accessibilityLabel={`Tap to reveal role for ${playerName}`}
          >
            <Text style={styles.peekText}>Tap to reveal your role</Text>
          </Pressable>
        </>
      ) : (
        <>
          <RoleCard
            role={role}
            mafiaTeammates={mafiaTeammates}
            onFlipped={undefined}
          />
          <Pressable
            style={styles.doneButton}
            onPress={handleDone}
            accessibilityLabel="Done, pass to next player"
          >
            <Text style={styles.doneText}>Done — Pass to next player</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  passText: {
    color: colors.textSecondary,
    fontSize: fontSize.lg,
    marginBottom: spacing.sm,
  },
  playerName: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "bold",
    marginBottom: spacing.xl,
    textAlign: "center",
  },
  peekButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: 16,
  },
  peekText: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "600",
  },
  doneButton: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    marginTop: spacing.xl,
  },
  doneText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
  },
});
