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
import { useAdapterManager } from "../providers/AdapterManager";
import { OnlineAdapter } from "../adapters/online-adapter";
import { convex } from "../lib/convex";
import { useTranslation } from "react-i18next";

type Props = NativeStackScreenProps<RootStackParamList, "JoinRoom">;

export function JoinRoomScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const mode = route.params?.mode ?? "online";
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);
  const { setAdapter } = useAdapterManager();

  function handleCodeChange(text: string) {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setCode(cleaned);
    setError(null);
  }

  async function handleJoin() {
    if (code.length < 6) {
      setError(t("join.invalidCode"));
      return;
    }
    setJoining(true);
    setError(null);
    try {
      const adapter = new OnlineAdapter(convex);
      setAdapter(adapter);
      await adapter.connect({
        mode: "online",
        convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL ?? "",
        authToken: "",
      });
      await adapter.joinRoom(code.trim().toUpperCase());
      const roomId = adapter.roomId!;
      navigation.replace("RoomLobby", { roomId, mode });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to join room.");
    } finally {
      setJoining(false);
    }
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
            <Text style={styles.backText}>‹ {t("common.back")}</Text>
          </Pressable>
          <Text style={styles.title}>{t("join.title")}</Text>
        </View>

        {/* Code entry card */}
        <View style={[commonStyles.frostedCard, styles.card]}>
          <Text style={styles.cardTitle}>{t("join.enterCode")}</Text>
          <Text style={styles.cardSubtitle}>{t("join.askHost")}</Text>
          <TextInput
            ref={inputRef}
            style={[styles.codeInput, error ? styles.codeInputError : null]}
            value={code}
            onChangeText={handleCodeChange}
            placeholder={t("join.codePlaceholder")}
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
            disabled={joining || code.length < 6}
            accessibilityRole="button"
            accessibilityLabel="Join room"
          >
            {joining ? (
              <ActivityIndicator color={colors.textPrimary} />
            ) : (
              <Text style={styles.joinBtnText}>{t("join.joinButton")}</Text>
            )}
          </Pressable>
        </View>

        {/* Browse public rooms (online mode only) */}
        {mode === "online" && (
          <View style={styles.browseSection}>
            <Text style={styles.sectionTitle}>{t("join.browsePublic")}</Text>
            <Text style={styles.comingSoon}>{t("join.comingSoon")}</Text>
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
  comingSoon: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: "center",
    paddingVertical: spacing.md,
  },
});
