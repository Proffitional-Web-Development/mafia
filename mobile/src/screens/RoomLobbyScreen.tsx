import { useState, useEffect } from "react";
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
import { PlayerList } from "../components/PlayerList";
import type { PlayerInfo as ComponentPlayerInfo } from "../components/PlayerList";
import { ShareButton } from "../components/ShareButton";
import { useAdapter } from "../providers/AdapterProvider";
import { useAdapterManager } from "../providers/AdapterManager";
import type { PlayerInfo, RoomInfo } from "../adapters/types";
import { useTranslation } from "react-i18next";

type Props = NativeStackScreenProps<RootStackParamList, "RoomLobby">;

export function RoomLobbyScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { roomId, mode } = route.params;
  const adapter = useAdapter();
  const { clearAdapter } = useAdapterManager();

  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [players, setPlayers] = useState<PlayerInfo[]>([]);

  useEffect(() => {
    const unsubs = [
      adapter.subscribeRoom(setRoom),
      adapter.subscribePlayers(setPlayers),
    ];
    return () => unsubs.forEach((u) => u());
  }, [adapter]);

  const myPlayerId = adapter.getMyPlayerId();
  const isOwner = room != null && myPlayerId != null && room.ownerId === myPlayerId;
  const canStart = players.length >= 4;
  const roomCode = room?.code ?? "...";

  // Derive settings from room — fall back to sensible defaults while loading
  const settings: RoomSettings = {
    discussionDuration: 120,
    maxPlayers: 12,
    enableSheikh: true,
    enableGirl: true,
    enableBoy: true,
    memeLevel: "normal",
    isPublic: false,
    ...(room?.settings as Partial<RoomSettings> | undefined),
  };

  // Map adapter PlayerInfo → PlayerList component's PlayerInfo shape
  const componentPlayers: ComponentPlayerInfo[] = players.map((p) => ({
    userId: p.userId,
    username: p.name,
    isOwner: p.userId === room?.ownerId,
    isAlive: p.isAlive,
    joinedAt: 0,
  }));

  function handleCopyCode() {
    Clipboard.setString(roomCode);
    Alert.alert(t("lobby.copied"), t("lobby.copiedMessage", { code: roomCode }));
  }

  async function handleStartGame() {
    if (!canStart) return;
    try {
      await adapter.startGame();
      navigation.replace("Game", { gameId: roomId, mode });
    } catch (err) {
      Alert.alert(t("common.error"), err instanceof Error ? err.message : t("common.networkError"));
    }
  }

  function handleLeave() {
    Alert.alert(t("lobby.leaveRoom"), t("lobby.leaveConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: async () => {
          try {
            await adapter.leaveRoom();
            await clearAdapter();
          } catch {
            // best-effort — clear adapter and navigate regardless
          }
          navigation.replace("Home");
        },
      },
    ]);
  }

  async function handleKick(playerId: string) {
    try {
      await adapter.kickPlayer(playerId);
    } catch (err) {
      Alert.alert(t("common.error"), err instanceof Error ? err.message : t("common.networkError"));
    }
  }

  async function updateSetting<K extends keyof RoomSettings>(
    key: K,
    value: RoomSettings[K],
  ) {
    try {
      await adapter.updateSettings({ [key]: value });
    } catch (err) {
      Alert.alert(t("common.error"), err instanceof Error ? err.message : t("common.networkError"));
    }
  }

  return (
    <View style={commonStyles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Room code hero */}
        <View style={styles.heroSection}>
          <Text style={styles.heroLabel}>{t("lobby.roomCode")}</Text>
          <Pressable
            style={styles.codeRow}
            onPress={handleCopyCode}
            accessibilityRole="button"
            accessibilityLabel={`Room code ${roomCode}, tap to copy`}
          >
            <Text style={styles.codeText}>{roomCode}</Text>
            <Text style={styles.copyIcon}>⎘</Text>
          </Pressable>
          <Text style={styles.copyHint}>{t("lobby.tapToCopy")}</Text>
          <ShareButton roomCode={roomCode} />
        </View>

        {/* Players */}
        <View style={[commonStyles.frostedCard, styles.section]}>
          <Text style={styles.sectionTitle}>
            {t("lobby.playersCount", { count: players.length })} / {settings.maxPlayers}
          </Text>
          <PlayerList
            players={componentPlayers}
            currentUserId={myPlayerId ?? undefined}
            onKick={isOwner ? handleKick : undefined}
          />
        </View>

        {/* Settings — owner only */}
        {isOwner && (
          <View style={[commonStyles.frostedCard, styles.section]}>
            <Text style={styles.sectionTitle}>{t("lobby.roomSettings")}</Text>

            {/* Discussion Duration */}
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>{t("lobby.discussionTime")}</Text>
                <Text style={styles.settingValue}>
                  {settings.discussionDuration}{t("lobby.seconds")}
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
                      {secs}{t("lobby.seconds")}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Max Players */}
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>{t("lobby.maxPlayers")}</Text>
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
            <Text style={styles.subsectionTitle}>{t("lobby.enabledRoles")}</Text>

            {(
              [
                { key: "enableSheikh", labelKey: "roles.sheikh" },
                { key: "enableGirl", labelKey: "roles.girl" },
                { key: "enableBoy", labelKey: "roles.boy" },
              ] as { key: keyof RoomSettings; labelKey: string }[]
            ).map(({ key, labelKey }) => (
              <View key={key} style={styles.toggleRow}>
                <Text style={styles.settingLabel}>{t(labelKey)}</Text>
                <Switch
                  value={settings[key] as boolean}
                  onValueChange={(v) => updateSetting(key, v)}
                  trackColor={{
                    false: colors.surfaceLight,
                    true: colors.primary,
                  }}
                  thumbColor={colors.textPrimary}
                  accessibilityLabel={`Toggle ${t(labelKey)}`}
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
                {canStart ? t("lobby.startGame") : t("lobby.needMore", { count: 4 - players.length })}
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
            <Text style={styles.leaveBtnText}>{t("lobby.leaveRoom")}</Text>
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
