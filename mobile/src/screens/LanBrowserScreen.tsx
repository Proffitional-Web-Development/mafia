import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import { commonStyles } from "../lib/styles";
import { colors, spacing, fontSize } from "../theme";
import { QRCodeView } from "../components/QRCode";
import { startDiscovery, type DiscoveredHost } from "../lan/discovery";
import { LanAdapter } from "../adapters/lan-adapter";

// ─── Types ────────────────────────────────────────────────────────────────────

interface HostingState {
  roomCode: string;
  playerCount: number;
  adapter: LanAdapter;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export function LanBrowserScreen() {
  const [hosting, setHosting] = useState<HostingState | null>(null);
  const [discovered, setDiscovered] = useState<DiscoveredHost[]>([]);
  const [manualAddress, setManualAddress] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [joining, setJoining] = useState(false);
  const adapterRef = useRef<LanAdapter | null>(null);

  // mDNS discovery
  useEffect(() => {
    const stop = startDiscovery(
      (host) => setDiscovered((prev) => {
        const exists = prev.some((h) => h.name === host.name);
        return exists ? prev : [...prev, host];
      }),
      (name) => setDiscovered((prev) => prev.filter((h) => h.name !== name)),
    );
    return stop;
  }, []);

  // ── Hosting ────────────────────────────────────────────────────────────────

  const handleHostGame = async () => {
    const name = displayName.trim() || "Host";
    const adapter = new LanAdapter();
    adapterRef.current = adapter;

    try {
      await adapter.connect({ mode: "lan", host: true, displayName: name });

      let roomCode = "";
      let playerCount = 1;

      const unsubRoom = adapter.subscribeRoom((room) => {
        roomCode = room.code;
        setHosting((prev) =>
          prev ? { ...prev, roomCode } : { roomCode, playerCount, adapter },
        );
      });

      const unsubPlayers = adapter.subscribePlayers((players) => {
        playerCount = players.length;
        setHosting((prev) =>
          prev ? { ...prev, playerCount } : null,
        );
      });

      adapter.onConnectionLost(() => {
        unsubRoom();
        unsubPlayers();
        setHosting(null);
      });

      setHosting({ roomCode: roomCode || "------", playerCount, adapter });
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to start hosting");
    }
  };

  const handleStartGame = async () => {
    if (!hosting) return;
    try {
      await hosting.adapter.startGame();
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to start game");
    }
  };

  const handleStopHosting = async () => {
    await hosting?.adapter.disconnect();
    setHosting(null);
  };

  // ── Joining ────────────────────────────────────────────────────────────────

  const handleJoinHost = async (host: DiscoveredHost) => {
    const name = displayName.trim() || "Player";
    setJoining(true);
    const adapter = new LanAdapter();
    adapterRef.current = adapter;

    try {
      await adapter.connect({
        mode: "lan",
        host: false,
        hostAddress: `ws://${host.ip}:${host.port}`,
        displayName: name,
      });
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to join");
    } finally {
      setJoining(false);
    }
  };

  const handleJoinManual = async () => {
    const addr = manualAddress.trim();
    if (!addr) {
      Alert.alert("Enter address", "Please enter the host IP address (e.g. 192.168.1.5)");
      return;
    }
    const name = displayName.trim() || "Player";
    setJoining(true);
    const adapter = new LanAdapter();
    adapterRef.current = adapter;

    try {
      const wsAddr = addr.startsWith("ws://") ? addr : `ws://${addr}:7890`;
      await adapter.connect({ mode: "lan", host: false, hostAddress: wsAddr, displayName: name });
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to join");
    } finally {
      setJoining(false);
    }
  };

  const handleScanQR = () => {
    Alert.alert("Coming Soon", "QR code scanning requires a camera native module (expo-camera).");
  };

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <View style={commonStyles.screen}>
      <View style={{ backgroundColor: "#FFA500", padding: 8, alignItems: "center" }}>
        <Text style={{ color: "#000", fontWeight: "bold" }}>
          Experimental - LAN networking not yet implemented
        </Text>
      </View>
      <View style={styles.header}>
        <Text style={styles.title}>LAN Game</Text>
        <Text style={styles.subtitle}>Play on the same Wi-Fi network</Text>
      </View>

      {/* Display name input */}
      {!hosting && (
        <View style={styles.section}>
          <Text style={styles.label}>Your Name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Enter your display name"
            placeholderTextColor={colors.textMuted}
            maxLength={24}
          />
        </View>
      )}

      {/* ── Hosting panel ── */}
      {hosting ? (
        <View style={[commonStyles.frostedCard, styles.section]}>
          <View style={styles.hostingHeader}>
            <Text style={styles.sectionTitle}>Hosting</Text>
            <TouchableOpacity onPress={handleStopHosting} style={styles.stopButton}>
              <Text style={styles.stopButtonText}>Stop</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.roomCodeRow}>
            <Text style={styles.roomCodeLabel}>Room Code</Text>
            <Text style={styles.roomCode}>{hosting.roomCode}</Text>
          </View>

          <View style={styles.qrWrapper}>
            <QRCodeView value={hosting.roomCode} size={160} />
          </View>

          <Text style={styles.playerCount}>
            {hosting.playerCount} player{hosting.playerCount !== 1 ? "s" : ""} connected
          </Text>

          <TouchableOpacity
            style={[styles.primaryButton, hosting.playerCount < 4 && styles.buttonDisabled]}
            onPress={handleStartGame}
            disabled={hosting.playerCount < 4}
          >
            <Text style={styles.primaryButtonText}>
              {hosting.playerCount < 4 ? `Need ${4 - hosting.playerCount} more` : "Start Game"}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.section}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleHostGame}>
            <Text style={styles.primaryButtonText}>Host a Game</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Discovery list ── */}
      {!hosting && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Nearby Games{discovered.length > 0 ? ` (${discovered.length})` : ""}
          </Text>

          {discovered.length === 0 ? (
            <View style={[commonStyles.frostedCard, styles.emptyCard]}>
              <Text style={styles.emptyText}>No games found on this network</Text>
              <Text style={styles.emptyHint}>
                Discovery requires react-native-zeroconf (not available in Expo Go)
              </Text>
            </View>
          ) : (
            <FlatList
              data={discovered}
              keyExtractor={(item) => item.name}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[commonStyles.frostedCard, styles.hostRow]}
                  onPress={() => handleJoinHost(item)}
                  disabled={joining}
                >
                  <View>
                    <Text style={styles.hostName}>{item.name}</Text>
                    <Text style={styles.hostMeta}>
                      {item.ip}:{item.port} · Room {item.roomCode}
                    </Text>
                  </View>
                  {joining ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <Text style={styles.joinText}>Join</Text>
                  )}
                </TouchableOpacity>
              )}
              scrollEnabled={false}
            />
          )}
        </View>
      )}

      {/* ── Manual join ── */}
      {!hosting && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Join Manually</Text>
          <View style={styles.manualRow}>
            <TextInput
              style={[styles.input, styles.manualInput]}
              value={manualAddress}
              onChangeText={setManualAddress}
              placeholder="192.168.1.5  or  192.168.1.5:7890"
              placeholderTextColor={colors.textMuted}
              keyboardType="url"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[styles.primaryButton, styles.joinButton, joining && styles.buttonDisabled]}
              onPress={handleJoinManual}
              disabled={joining}
            >
              {joining ? (
                <ActivityIndicator color={colors.textPrimary} size="small" />
              ) : (
                <Text style={styles.primaryButtonText}>Join</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.secondaryButton} onPress={handleScanQR}>
            <Text style={styles.secondaryButtonText}>Scan QR Code</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  label: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    fontSize: fontSize.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.sm + 4,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  secondaryButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm + 4,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  secondaryButtonText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
  },
  // Hosting panel
  hostingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  stopButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.error,
  },
  stopButtonText: {
    color: colors.error,
    fontSize: fontSize.sm,
  },
  roomCodeRow: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
  roomCodeLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  roomCode: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl + 8,
    fontWeight: "800",
    letterSpacing: 6,
  },
  qrWrapper: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
  playerCount: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  // Discovery list
  emptyCard: {
    alignItems: "center",
    paddingVertical: spacing.lg,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  emptyHint: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    textAlign: "center",
  },
  hostRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  hostName: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
  hostMeta: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  joinText: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  // Manual join
  manualRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  manualInput: {
    flex: 1,
  },
  joinButton: {
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
  },
});
