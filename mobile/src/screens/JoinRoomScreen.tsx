import { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";

type Props = NativeStackScreenProps<RootStackParamList, "JoinRoom">;

// Placeholder public rooms for browse section
const PLACEHOLDER_ROOMS = [
  { roomId: "r1", code: "ABC123", ownerUsername: "Alice", playerCount: 3, maxPlayers: 12 },
  { roomId: "r2", code: "XYZ789", ownerUsername: "Bob", playerCount: 7, maxPlayers: 10 },
  { roomId: "r3", code: "QRP456", ownerUsername: "Carol", playerCount: 5, maxPlayers: 12 },
];

export function JoinRoomScreen({ navigation, route }: Props) {
  const mode = route.params?.mode ?? "online";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  function handleCodeChange(text: string) {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setCode(cleaned);
    setError(null);
  }

  async function handleJoin() {
    if (code.length < 6) {
      setError("Please enter a 6-character room code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // TODO: call joinRoom Convex mutation
      // For now navigate with placeholder roomId
      navigation.replace("RoomLobby", { roomId: code, mode });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to join room.");
    } finally {
      setLoading(false);
    }
  }

  function handleBrowseJoin(roomId: string) {
    navigation.replace("RoomLobby", { roomId, mode });
  }

  return (
    <KeyboardAvoidingView
      style={commonStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
          <Text style={styles.title}>Join Room</Text>
        </View>

        {/* Code entry card */}
        <View style={[commonStyles.frostedCard, styles.card]}>
          <Text style={styles.cardTitle}>Enter Room Code</Text>
          <Text style={styles.cardSubtitle}>Ask the host for the 6-character code</Text>
          <TextInput
            ref={inputRef}
            style={[styles.codeInput, error ? styles.codeInputError : null]}
            value={code}
            onChangeText={handleCodeChange}
            placeholder="ABC123"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            maxLength={6}
            keyboardType="default"
            returnKeyType="go"
            onSubmitEditing={handleJoin}
            accessibilityLabel="Room code input"
          />
          {error && <Text style={styles.errorText}>{error}</Text>}
          <Pressable
            style={({ pressed }) => [
              styles.joinBtn,
              code.length < 6 && styles.joinBtnDisabled,
              pressed && styles.joinBtnPressed,
            ]}
            onPress={handleJoin}
            disabled={loading || code.length < 6}
            accessibilityRole="button"
            accessibilityLabel="Join room"
          >
            {loading ? (
              <ActivityIndicator color={colors.textPrimary} />
            ) : (
              <Text style={styles.joinBtnText}>Join Room</Text>
            )}
          </Pressable>
        </View>

        {/* Browse public rooms (online mode only) */}
        {mode === "online" && (
          <View style={styles.browseSection}>
            <Text style={styles.sectionTitle}>Browse Public Rooms</Text>
            {PLACEHOLDER_ROOMS.map((room) => (
              <Pressable
                key={room.roomId}
                style={({ pressed }) => [
                  commonStyles.frostedCard,
                  styles.roomRow,
                  pressed && styles.roomRowPressed,
                ]}
                onPress={() => handleBrowseJoin(room.roomId)}
                accessibilityRole="button"
                accessibilityLabel={`Join ${room.ownerUsername}'s room, ${room.playerCount} of ${room.maxPlayers} players`}
              >
                <View style={styles.roomInfo}>
                  <Text style={styles.roomCode}>{room.code}</Text>
                  <Text style={styles.roomOwner}>by {room.ownerUsername}</Text>
                </View>
                <View style={styles.roomMeta}>
                  <Text style={styles.roomCount}>
                    {room.playerCount}/{room.maxPlayers}
                  </Text>
                  <Text style={styles.roomCountLabel}>players</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.sm,
  },
  backBtn: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingRight: spacing.md,
  },
  backText: {
    color: colors.primary,
    fontSize: fontSize.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "700",
  },
  card: {
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "600",
  },
  cardSubtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: -spacing.sm,
  },
  codeInput: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 12,
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 8,
    paddingVertical: spacing.md,
    minHeight: 64,
  },
  codeInputError: {
    borderColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: fontSize.sm,
    textAlign: "center",
  },
  joinBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  joinBtnDisabled: {
    opacity: 0.45,
  },
  joinBtnPressed: {
    backgroundColor: colors.primaryLight,
  },
  joinBtnText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  browseSection: {
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  roomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
  },
  roomRowPressed: {
    backgroundColor: "rgba(131,17,212,0.1)",
  },
  roomInfo: {
    flex: 1,
  },
  roomCode: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
    letterSpacing: 2,
  },
  roomOwner: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  roomMeta: {
    alignItems: "center",
  },
  roomCount: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
  roomCountLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  chevron: {
    color: colors.textMuted,
    fontSize: 22,
  },
});
