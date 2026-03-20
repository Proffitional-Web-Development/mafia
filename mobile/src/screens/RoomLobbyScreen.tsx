import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  Clipboard,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import type { RoomSettings } from "@mafia/engine";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";
import { PlayerList, type PlayerInfo } from "../components/PlayerList";
import { ShareButton } from "../components/ShareButton";

type Props = NativeStackScreenProps<RootStackParamList, "RoomLobby">;

// Placeholder data — will be replaced with Convex subscription
const CURRENT_USER_ID = "u1";

const PLACEHOLDER_PLAYERS: PlayerInfo[] = [
  { userId: "u1", username: "You", isOwner: true, isAlive: true, joinedAt: Date.now() - 5000 },
  { userId: "u2", username: "Alice", isOwner: false, isAlive: true, joinedAt: Date.now() - 4000 },
  { userId: "u3", username: "Bob", isOwner: false, isAlive: true, joinedAt: Date.now() - 3000 },
];

export function RoomLobbyScreen({ navigation, route }: Props) {
  const { roomId, mode } = route.params;

  // Placeholder room code derived from roomId for now
  const roomCode = roomId.length === 6 ? roomId : "DEMO01";

  const isOwner = true; // placeholder — compare currentUserId to ownerId
  const players = PLACEHOLDER_PLAYERS;
  const canStart = players.length >= 4;

  const [settings, setSettings] = useState<RoomSettings>({
    discussionDuration: 120,
    maxPlayers: 12,
    enableSheikh: true,
    enableGirl: true,
    enableBoy: true,
    memeLevel: "normal",
    isPublic: false,
  });

  function handleCopyCode() {
    Clipboard.setString(roomCode);
    Alert.alert("Copied!", `Room code ${roomCode} copied to clipboard.`);
  }

  function handleStartGame() {
    if (!canStart) return;
    // TODO: call startGame Convex mutation
    navigation.replace("Game", { gameId: roomId, mode });
  }

  function handleLeave() {
    Alert.alert("Leave Room", "Are you sure you want to leave?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: () => {
          // TODO: call leaveRoom Convex mutation
          navigation.replace("Home");
        },
      },
    ]);
  }

  function updateSetting<K extends keyof RoomSettings>(
    key: K,
    value: RoomSettings[K],
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    // TODO: call updateRoomSettings Convex mutation
  }

  return (
    <View style={commonStyles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Room code hero */}
        <View style={styles.heroSection}>
          <Text style={styles.heroLabel}>Room Code</Text>
          <Pressable
            style={styles.codeRow}
            onPress={handleCopyCode}
            accessibilityRole="button"
            accessibilityLabel={`Room code ${roomCode}, tap to copy`}
          >
            <Text style={styles.codeText}>{roomCode}</Text>
            <Text style={styles.copyIcon}>⎘</Text>
          </Pressable>
          <Text style={styles.copyHint}>Tap to copy and share</Text>
          <ShareButton roomCode={roomCode} />
        </View>

        {/* Players */}
        <View style={[commonStyles.frostedCard, styles.section]}>
          <Text style={styles.sectionTitle}>
            Players ({players.length}/{settings.maxPlayers})
          </Text>
          <PlayerList players={players} currentUserId={CURRENT_USER_ID} />
        </View>

        {/* Settings — owner only */}
        {isOwner && (
          <View style={[commonStyles.frostedCard, styles.section]}>
            <Text style={styles.sectionTitle}>Room Settings</Text>

            {/* Discussion Duration */}
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Discussion Time</Text>
                <Text style={styles.settingValue}>
                  {settings.discussionDuration}s
                </Text>
              </View>
              <View style={styles.durationBtns}>
                {[60, 90, 120, 180].map((secs) => (
                  <Pressable
                    key={secs}
                    style={[
                      styles.durationBtn,
                      settings.discussionDuration === secs &&
                        styles.durationBtnActive,
                    ]}
                    onPress={() => updateSetting("discussionDuration", secs)}
                    accessibilityRole="button"
                    accessibilityLabel={`${secs} seconds`}
                  >
                    <Text
                      style={[
                        styles.durationBtnText,
                        settings.discussionDuration === secs &&
                          styles.durationBtnTextActive,
                      ]}
                    >
                      {secs}s
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Max Players */}
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Max Players</Text>
                <Text style={styles.settingValue}>{settings.maxPlayers}</Text>
              </View>
              <View style={styles.durationBtns}>
                {[6, 8, 10, 12].map((n) => (
                  <Pressable
                    key={n}
                    style={[
                      styles.durationBtn,
                      settings.maxPlayers === n && styles.durationBtnActive,
                    ]}
                    onPress={() => updateSetting("maxPlayers", n)}
                    accessibilityRole="button"
                    accessibilityLabel={`${n} players`}
                  >
                    <Text
                      style={[
                        styles.durationBtnText,
                        settings.maxPlayers === n &&
                          styles.durationBtnTextActive,
                      ]}
                    >
                      {n}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.divider} />
            <Text style={styles.subsectionTitle}>Enabled Roles</Text>

            {(
              [
                { key: "enableSheikh", label: "Sheikh" },
                { key: "enableGirl", label: "Girl" },
                { key: "enableBoy", label: "Boy" },
              ] as { key: keyof RoomSettings; label: string }[]
            ).map(({ key, label }) => (
              <View key={key} style={styles.toggleRow}>
                <Text style={styles.settingLabel}>{label}</Text>
                <Switch
                  value={settings[key] as boolean}
                  onValueChange={(v) => updateSetting(key, v)}
                  trackColor={{
                    false: colors.surfaceLight,
                    true: colors.primary,
                  }}
                  thumbColor={colors.textPrimary}
                  accessibilityLabel={`Toggle ${label}`}
                />
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          {isOwner && (
            <Pressable
              style={({ pressed }) => [
                styles.startBtn,
                !canStart && styles.startBtnDisabled,
                pressed && canStart && styles.startBtnPressed,
              ]}
              onPress={handleStartGame}
              disabled={!canStart}
              accessibilityRole="button"
              accessibilityLabel={
                canStart
                  ? "Start game"
                  : "Need at least 4 players to start"
              }
            >
              <Text style={styles.startBtnText}>
                {canStart ? "Start Game" : `Need ${4 - players.length} more player(s)`}
              </Text>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [
              styles.leaveBtn,
              pressed && styles.leaveBtnPressed,
            ]}
            onPress={handleLeave}
            accessibilityRole="button"
            accessibilityLabel="Leave room"
          >
            <Text style={styles.leaveBtnText}>Leave Room</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  heroSection: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  heroLabel: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 44,
  },
  codeText: {
    color: colors.textPrimary,
    fontSize: 44,
    fontWeight: "800",
    letterSpacing: 8,
    fontVariant: ["tabular-nums"],
  },
  copyIcon: {
    color: colors.primary,
    fontSize: 28,
  },
  copyHint: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  subsectionTitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: spacing.xs,
  },
  settingRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  settingInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  settingLabel: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
  },
  settingValue: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  durationBtns: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  durationBtn: {
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  durationBtnActive: {
    backgroundColor: "rgba(131,17,212,0.3)",
    borderColor: colors.primary,
  },
  durationBtnText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "500",
  },
  durationBtnTextActive: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: colors.frostedBorder,
    marginVertical: spacing.sm,
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 44,
  },
  actions: {
    gap: spacing.md,
  },
  startBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 56,
    justifyContent: "center",
  },
  startBtnDisabled: {
    opacity: 0.45,
  },
  startBtnPressed: {
    backgroundColor: colors.primaryLight,
  },
  startBtnText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  leaveBtn: {
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  leaveBtnPressed: {
    backgroundColor: "rgba(239,68,68,0.1)",
  },
  leaveBtnText: {
    color: colors.error,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
});
