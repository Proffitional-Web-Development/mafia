/**
 * VoiceModerationControls — owner-only voice management panel.
 * Shows mute toggles per player, Mute All / Unmute All buttons,
 * and a Disable Voice toggle. Only renders when isOwner=true.
 *
 * Usage:
 *   <VoiceModerationControls
 *     isOwner={true}
 *     gameId={gameId}
 *     players={players}
 *     mutedPlayers={mutedPlayerIds}
 *     voiceEnabled={voiceEnabled}
 *   />
 *
 * Convex mutations are called via useMutation with makeFunctionReference.
 * When convex generate runs, replace refs with api.voice.* imports.
 */

import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { colors, spacing } from "../../theme";

// ---------------------------------------------------------------------------
// Convex function references
// ---------------------------------------------------------------------------

const mutePlayerRef = makeFunctionReference<
  "mutation",
  { gameId: string; playerId: string; muted: boolean },
  null
>("voice:mutePlayer");

const muteAllRef = makeFunctionReference<"mutation", { gameId: string }, null>(
  "voice:muteAll",
);

const unmuteAllRef = makeFunctionReference<"mutation", { gameId: string }, null>(
  "voice:unmuteAll",
);

const toggleRoomVoiceRef = makeFunctionReference<
  "mutation",
  { gameId: string; enabled: boolean },
  null
>("voice:toggleRoomVoice");

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ModerationPlayer {
  id: string;
  name: string;
  isAlive: boolean;
}

interface VoiceModerationControlsProps {
  isOwner: boolean;
  gameId: string;
  players: ModerationPlayer[];
  mutedPlayers: string[];
  voiceEnabled: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VoiceModerationControls({
  isOwner,
  gameId,
  players,
  mutedPlayers,
  voiceEnabled,
}: VoiceModerationControlsProps) {
  const mutePlayer = useMutation(mutePlayerRef);
  const muteAll = useMutation(muteAllRef);
  const unmuteAll = useMutation(unmuteAllRef);
  const toggleRoomVoice = useMutation(toggleRoomVoiceRef);

  if (!isOwner) return null;

  const handleToggleMute = (playerId: string, currentlyMuted: boolean) => {
    mutePlayer({ gameId, playerId, muted: !currentlyMuted }).catch(
      console.error,
    );
  };

  const handleMuteAll = () => {
    muteAll({ gameId }).catch(console.error);
  };

  const handleUnmuteAll = () => {
    unmuteAll({ gameId }).catch(console.error);
  };

  const handleToggleVoice = (enabled: boolean) => {
    toggleRoomVoice({ gameId, enabled }).catch(console.error);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Voice Controls</Text>

      {/* Disable Voice toggle */}
      <View style={styles.row}>
        <Text style={styles.label}>Voice Enabled</Text>
        <Switch
          value={voiceEnabled}
          onValueChange={handleToggleVoice}
          trackColor={{ false: colors.surfaceLight, true: colors.primary }}
          thumbColor={voiceEnabled ? colors.textPrimary : colors.textMuted}
        />
      </View>

      {/* Bulk controls */}
      <View style={styles.bulkRow}>
        <TouchableOpacity style={styles.bulkButton} onPress={handleMuteAll}>
          <Text style={styles.bulkButtonText}>🔇 Mute All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.bulkButton, styles.bulkButtonAlt]}
          onPress={handleUnmuteAll}
        >
          <Text style={styles.bulkButtonText}>🎤 Unmute All</Text>
        </TouchableOpacity>
      </View>

      {/* Per-player mute toggles */}
      <ScrollView style={styles.playerList} showsVerticalScrollIndicator={false}>
        {players.map((player) => {
          const isMuted = mutedPlayers.includes(player.id);
          return (
            <TouchableOpacity
              key={player.id}
              style={styles.playerRow}
              onPress={() => handleToggleMute(player.id, isMuted)}
              accessibilityLabel={`${isMuted ? "Unmute" : "Mute"} ${player.name}`}
            >
              <Text style={[styles.playerName, !player.isAlive && styles.deadPlayer]}>
                {player.name}
                {!player.isAlive && " 💀"}
              </Text>
              <View style={[styles.muteBadge, isMuted && styles.muteBadgeActive]}>
                <Text style={styles.muteBadgeText}>{isMuted ? "🔇" : "🎤"}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    gap: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  bulkRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  bulkButton: {
    flex: 1,
    backgroundColor: colors.error + "33",
    borderRadius: 8,
    paddingVertical: spacing.sm,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.error + "66",
  },
  bulkButtonAlt: {
    backgroundColor: colors.primary + "33",
    borderColor: colors.primary + "66",
  },
  bulkButtonText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  playerList: {
    maxHeight: 200,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.frostedBorder,
  },
  playerName: {
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
  deadPlayer: {
    color: colors.textMuted,
  },
  muteBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
  },
  muteBadgeActive: {
    backgroundColor: colors.error + "33",
    borderWidth: 1,
    borderColor: colors.error + "66",
  },
  muteBadgeText: {
    fontSize: 14,
  },
});
