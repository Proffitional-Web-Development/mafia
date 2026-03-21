import { useState, useEffect } from "react";
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useAuthActions } from "@convex-dev/auth/react";
import { useAction, useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { colors, fontSize, spacing } from "../theme";
import { useNavigation } from "@react-navigation/native";

const getCurrentUserRef = makeFunctionReference<"query", Record<string, never>, any>("users:getCurrentUser");
const updateDisplayNameRef = makeFunctionReference<"mutation", { displayName: string }, any>("users:updateDisplayName");
const toggleMusicRef = makeFunctionReference<"mutation", { musicEnabled: boolean }, any>("users:toggleMusic");

function SectionHeader({ label }: { label: string }) {
  return <Text style={styles.sectionHeader}>{label}</Text>;
}

function FrostedCard({ children }: { children: React.ReactNode }) {
  return <View style={styles.frostedCard}>{children}</View>;
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function Divider() {
  return <View style={styles.divider} />;
}

function Initials({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return (
    <View style={styles.avatarCircle}>
      <Text style={styles.avatarInitials}>{initials || "?"}</Text>
    </View>
  );
}

export function SettingsScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const { signOut } = useAuthActions();

  const user = useQuery(getCurrentUserRef, {});
  const updateDisplayName = useMutation(updateDisplayNameRef);
  const toggleMusic = useMutation(toggleMusicRef);

  const [displayName, setDisplayName] = useState("You");
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Sync display name from backend
  useEffect(() => {
    if (user?.displayName) {
      setDisplayName(user.displayName);
      setDraftName(user.displayName);
    }
    if (user?.musicEnabled !== undefined) {
      setAudioEnabled(user.musicEnabled);
    }
  }, [user]);

  const currentLang = i18n.language === "ar" ? "ar" : "en";

  const handleSaveName = async () => {
    const trimmed = draftName.trim();
    if (trimmed.length < 3 || trimmed.length > 32) {
      Alert.alert(t("common.error"), t("auth.usernameRules"));
      return;
    }
    setDisplayName(trimmed);
    setEditingName(false);
    try {
      await updateDisplayName({ displayName: trimmed });
    } catch (err: any) {
      console.warn("Failed to update display name:", err);
    }
  };

  const handleToggleAudio = async (value: boolean) => {
    setAudioEnabled(value);
    try {
      await toggleMusic({ musicEnabled: value });
    } catch (err: any) {
      console.warn("Failed to toggle music:", err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigation.reset({ index: 0, routes: [{ name: "Splash" }] });
    } catch (err: any) {
      console.warn("Failed to sign out:", err);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenTitle}>{t("settings.title")}</Text>

      {/* Profile section */}
      <SectionHeader label={t("settings.profile.title")} />
      <FrostedCard>
        <Row>
          <Initials name={displayName} />
          <View style={styles.nameBlock}>
            {editingName ? (
              <TextInput
                style={styles.nameInput}
                value={draftName}
                onChangeText={setDraftName}
                autoFocus
                onSubmitEditing={handleSaveName}
                returnKeyType="done"
                maxLength={32}
                placeholderTextColor={colors.textMuted}
              />
            ) : (
              <Text style={styles.displayName}>{displayName}</Text>
            )}
          </View>
          {editingName ? (
            <TouchableOpacity style={styles.editBtn} onPress={handleSaveName} activeOpacity={0.8}>
              <Text style={styles.editBtnText}>{t("settings.save")}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => { setDraftName(displayName); setEditingName(true); }}
              activeOpacity={0.8}
            >
              <Text style={styles.editBtnText}>{t("settings.edit")}</Text>
            </TouchableOpacity>
          )}
        </Row>
        <Divider />
        <Row>
          <Text style={styles.rowLabel}>{t("settings.profile.avatar")}</Text>
          <Text style={styles.rowMeta}>{t("settings.initialsV1")}</Text>
        </Row>
      </FrostedCard>

      {/* Language section */}
      <SectionHeader label={t("common.language")} />
      <FrostedCard>
        <View style={styles.langRow}>
          <TouchableOpacity
            style={[styles.langButton, currentLang === "en" && styles.langButtonActive]}
            onPress={() => i18n.changeLanguage("en")}
            activeOpacity={0.8}
          >
            <Text style={[styles.langButtonText, currentLang === "en" && styles.langButtonTextActive]}>
              {t("common.english")}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langButton, currentLang === "ar" && styles.langButtonActive]}
            onPress={() => i18n.changeLanguage("ar")}
            activeOpacity={0.8}
          >
            <Text style={[styles.langButtonText, currentLang === "ar" && styles.langButtonTextActive]}>
              {t("common.arabic")}
            </Text>
          </TouchableOpacity>
        </View>
      </FrostedCard>

      {/* Preferences section */}
      <SectionHeader label={t("settings.preferences.title")} />
      <FrostedCard>
        <Row>
          <Text style={styles.rowLabel}>{t("settings.audio")}</Text>
          <Switch
            value={audioEnabled}
            onValueChange={handleToggleAudio}
            trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            thumbColor={colors.textPrimary}
          />
        </Row>
        <Divider />
        <Row>
          <Text style={styles.rowLabel}>{t("settings.notifications")}</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            thumbColor={colors.textPrimary}
          />
        </Row>
      </FrostedCard>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.8}>
        <Text style={styles.signOutText}>{t("settings.signOut")}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  screenTitle: {
    color: colors.textPrimary,
    fontSize: fontSize.xl,
    fontWeight: "800",
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  frostedCard: {
    backgroundColor: colors.frostedBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.frostedBorder,
    marginHorizontal: spacing.md,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  nameBlock: {
    flex: 1,
  },
  displayName: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
  nameInput: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
    paddingVertical: 2,
  },
  editBtn: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  editBtnText: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: "700",
  },
  rowLabel: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: fontSize.sm,
    fontWeight: "500",
  },
  rowMeta: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  langRow: {
    flexDirection: "row",
    padding: spacing.sm,
    gap: spacing.sm,
  },
  langButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  langButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  langButtonText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  langButtonTextActive: {
    color: colors.textPrimary,
  },
  signOutBtn: {
    marginTop: spacing.xl,
    backgroundColor: "rgba(239,68,68,0.15)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.4)",
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  signOutText: {
    color: colors.error,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
});
