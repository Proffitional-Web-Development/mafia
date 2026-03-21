// LocalSetupScreen — configure a local (pass-the-phone) game.
// Player count stepper, name inputs, role toggles, discussion duration, and Start.

import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, fontSize, spacing } from "../theme";
import { commonStyles } from "../lib/styles";
import { useAdapterManager } from "../providers/AdapterManager";
import { LocalAdapter } from "../adapters/local-adapter";
import { useTranslation } from "react-i18next";

type Props = NativeStackScreenProps<RootStackParamList, "LocalSetup">;

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 20;
const MIN_DISCUSSION = 30;
const MAX_DISCUSSION = 600;
const DISCUSSION_STEP = 30;

export function LocalSetupScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [playerCount, setPlayerCount] = useState(5);
  const [names, setNames] = useState<string[]>(Array(5).fill(""));
  const [enableSheikh, setEnableSheikh] = useState(true);
  const [enableGirl, setEnableGirl] = useState(true);
  const [enableBoy, setEnableBoy] = useState(true);
  const [discussionDuration, setDiscussionDuration] = useState(120);

  const { setAdapter } = useAdapterManager();

  const inputRefs = useRef<(TextInput | null)[]>([]);

  // ── Player count stepper ──────────────────────────────────────────────────

  const changeCount = (delta: number) => {
    const next = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, playerCount + delta));
    if (next === playerCount) return;
    setPlayerCount(next);
    setNames((prev) => {
      const copy = [...prev];
      if (next > prev.length) {
        while (copy.length < next) copy.push("");
      } else {
        copy.splice(next);
      }
      return copy;
    });
  };

  const updateName = (index: number, value: string) => {
    setNames((prev) => {
      const copy = [...prev];
      copy[index] = value;
      return copy;
    });
  };

  // ── Discussion duration stepper ───────────────────────────────────────────

  const changeDiscussion = (delta: number) => {
    setDiscussionDuration((prev) =>
      Math.min(MAX_DISCUSSION, Math.max(MIN_DISCUSSION, prev + delta * DISCUSSION_STEP)),
    );
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s === 0 ? `${m}m` : `${m}m ${s}s`;
  };

  // ── Validation ────────────────────────────────────────────────────────────

  const allNamesFilled = names.every((n) => n.trim().length > 0);
  const canStart = allNamesFilled && playerCount >= MIN_PLAYERS;

  // ── Start game ────────────────────────────────────────────────────────────

  const handleStartGame = async () => {
    const adapter = new LocalAdapter();
    setAdapter(adapter);
    await adapter.connect({ mode: "local", playerNames: names.slice(0, playerCount) });
    await adapter.startGame();
    navigation.navigate("Game", { gameId: "local", mode: "local" });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={commonStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{t("localSetup.title")}</Text>
          <Text style={styles.subtitle}>{t("localSetup.subtitle")}</Text>
        </View>

        {/* Player count */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("localSetup.players")}</Text>
          <View style={styles.stepper}>
            <Pressable
              style={[styles.stepBtn, playerCount <= MIN_PLAYERS && styles.stepBtnDisabled]}
              onPress={() => changeCount(-1)}
              disabled={playerCount <= MIN_PLAYERS}
              accessibilityLabel="Decrease player count"
            >
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepValue}>{playerCount}</Text>
            <Pressable
              style={[styles.stepBtn, playerCount >= MAX_PLAYERS && styles.stepBtnDisabled]}
              onPress={() => changeCount(1)}
              disabled={playerCount >= MAX_PLAYERS}
              accessibilityLabel="Increase player count"
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        {/* Name inputs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("localSetup.playerNames")}</Text>
          {names.map((name, i) => (
            <TextInput
              key={i}
              ref={(r) => {
                inputRefs.current[i] = r;
              }}
              style={[styles.nameInput, name.trim().length === 0 && styles.nameInputEmpty]}
              value={name}
              onChangeText={(v) => updateName(i, v)}
              placeholder={t("localSetup.playerN", { n: i + 1 })}
              placeholderTextColor={colors.textMuted}
              returnKeyType={i < names.length - 1 ? "next" : "done"}
              onSubmitEditing={() => {
                if (i < names.length - 1) {
                  inputRefs.current[i + 1]?.focus();
                }
              }}
              maxLength={24}
              accessibilityLabel={`Name for player ${i + 1}`}
            />
          ))}
        </View>

        {/* Roles */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("localSetup.roles")}</Text>
          <RoleToggle label={t("roles.sheikh")} description={t("localSetup.sheikhDesc")} value={enableSheikh} onChange={setEnableSheikh} color="#f59e0b" />
          <RoleToggle label={t("roles.girl")} description={t("localSetup.girlDesc")} value={enableGirl} onChange={setEnableGirl} color="#ec4899" />
          <RoleToggle label={t("roles.boy")} description={t("localSetup.boyDesc")} value={enableBoy} onChange={setEnableBoy} color="#3b82f6" />
        </View>

        {/* Discussion duration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("localSetup.discussionTime")}</Text>
          <View style={styles.stepper}>
            <Pressable
              style={[styles.stepBtn, discussionDuration <= MIN_DISCUSSION && styles.stepBtnDisabled]}
              onPress={() => changeDiscussion(-1)}
              disabled={discussionDuration <= MIN_DISCUSSION}
              accessibilityLabel="Decrease discussion duration"
            >
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepValue}>{formatDuration(discussionDuration)}</Text>
            <Pressable
              style={[styles.stepBtn, discussionDuration >= MAX_DISCUSSION && styles.stepBtnDisabled]}
              onPress={() => changeDiscussion(1)}
              disabled={discussionDuration >= MAX_DISCUSSION}
              accessibilityLabel="Increase discussion duration"
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        {/* Start button */}
        <TouchableOpacity
          style={[styles.startButton, !canStart && styles.startButtonDisabled]}
          onPress={handleStartGame}
          disabled={!canStart}
          activeOpacity={0.85}
          accessibilityLabel="Start local game"
        >
          <Text style={styles.startText}>{t("localSetup.startGame")}</Text>
        </TouchableOpacity>

        {!allNamesFilled && (
          <Text style={styles.hint}>{t("localSetup.fillNames")}</Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Role toggle row ───────────────────────────────────────────────────────────

interface RoleToggleProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
  color: string;
}

function RoleToggle({ label, description, value, onChange, color }: RoleToggleProps) {
  return (
    <View style={roleStyles.row}>
      <View style={roleStyles.dot} />
      <View style={roleStyles.text}>
        <Text style={[roleStyles.label, { color }]}>{label}</Text>
        <Text style={roleStyles.desc}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: color + "66" }}
        thumbColor={value ? color : colors.textMuted}
        accessibilityLabel={`Toggle ${label} role`}
      />
    </View>
  );
}

const roleStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginRight: spacing.sm,
  },
  text: {
    flex: 1,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  desc: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
});

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    alignItems: "center",
  },
  backBtn: {
    position: "absolute",
    left: 0,
    top: spacing.xl,
    padding: spacing.sm,
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
  },
  backArrow: {
    color: colors.textSecondary,
    fontSize: fontSize.xl,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    paddingVertical: spacing.sm,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepBtnDisabled: {
    opacity: 0.3,
  },
  stepBtnText: {
    color: colors.textPrimary,
    fontSize: fontSize.xl,
    fontWeight: "600",
    lineHeight: 28,
  },
  stepValue: {
    color: colors.textPrimary,
    fontSize: fontSize.xl,
    fontWeight: "700",
    minWidth: 60,
    textAlign: "center",
  },
  nameInput: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: fontSize.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  nameInputEmpty: {
    borderColor: "rgba(255,255,255,0.05)",
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: spacing.md + 4,
    alignItems: "center",
    marginTop: spacing.sm,
    minHeight: 56,
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  startButtonDisabled: {
    opacity: 0.4,
    shadowOpacity: 0,
    elevation: 0,
  },
  startText: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  hint: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    textAlign: "center",
    marginTop: spacing.sm,
  },
});
