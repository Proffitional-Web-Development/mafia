import { useState } from "react";
import { View, Text, StyleSheet, Pressable, Alert } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";
import { ModePickerModal, type GameMode } from "../components/ModePickerModal";
import { useAdapterManager } from "../providers/AdapterManager";
import { OnlineAdapter } from "../adapters/online-adapter";
import { convex } from "../lib/convex";
import { useTranslation } from "react-i18next";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);
  const [modalPurpose, setModalPurpose] = useState<"create" | "join">("create");
  const { setAdapter } = useAdapterManager();

  function openCreate() {
    setModalPurpose("create");
    setModalVisible(true);
  }

  function openJoin() {
    setModalPurpose("join");
    setModalVisible(true);
  }

  async function handleModeSelect(mode: GameMode) {
    setModalVisible(false);
    if (modalPurpose === "create") {
      if (mode === "online") {
        try {
          const adapter = new OnlineAdapter(convex);
          setAdapter(adapter);
          await adapter.connect({
            mode: "online",
            convexUrl: process.env.EXPO_PUBLIC_CONVEX_URL ?? "",
            authToken: "",
          });
          await adapter.createRoom({});
          const roomId = adapter.roomId!;
          navigation.navigate("RoomLobby", { roomId, mode });
        } catch (err) {
          Alert.alert(t("common.error"), t("common.networkError"));
        }
      } else if (mode === "lan") {
        if (__DEV__) {
          navigation.navigate("LanBrowser");
        }
      } else {
        navigation.navigate("LocalSetup");
      }
    } else {
      navigation.navigate("JoinRoom", { mode });
    }
  }

  return (
    <View style={[commonStyles.screen, styles.container]}>
      {/* Settings button */}
      <Pressable
        style={styles.settingsBtn}
        onPress={() => navigation.navigate("Settings")}
        accessibilityRole="button"
        accessibilityLabel="Settings"
      >
        <Text style={styles.settingsIcon}>⚙</Text>
      </Pressable>

      {/* Hero */}
      <View style={styles.hero}>
        <Text style={styles.title}>{t("auth.title")}</Text>
        <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
      </View>

      {/* Actions */}
      <View style={styles.buttons}>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
          ]}
          onPress={openCreate}
          accessibilityRole="button"
          accessibilityLabel="Create game"
        >
          <Text style={styles.buttonText}>{t("mobile.createGame")}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.button,
            styles.secondaryButton,
            pressed && styles.secondaryButtonPressed,
          ]}
          onPress={openJoin}
          accessibilityRole="button"
          accessibilityLabel="Join game"
        >
          <Text style={styles.buttonText}>{t("mobile.joinGame")}</Text>
        </Pressable>
      </View>

      {/* Mode picker modal */}
      <ModePickerModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSelect={handleModeSelect}
        title={modalPurpose === "create" ? t("mobile.createGame") : t("mobile.joinGame")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  settingsBtn: {
    position: "absolute",
    top: spacing.xl,
    right: spacing.lg,
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  settingsIcon: {
    color: colors.textSecondary,
    fontSize: 24,
  },
  hero: {
    alignItems: "center",
    marginBottom: spacing.xxl,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 48,
    fontWeight: "bold",
    letterSpacing: 4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    marginTop: spacing.sm,
  },
  buttons: {
    width: "80%",
    gap: spacing.md,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  buttonPressed: {
    backgroundColor: colors.primaryLight,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryButtonPressed: {
    backgroundColor: "rgba(131,17,212,0.15)",
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
});
