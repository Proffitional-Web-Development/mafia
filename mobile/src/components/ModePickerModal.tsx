import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TouchableWithoutFeedback,
} from "react-native";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";

export type GameMode = "online" | "lan" | "local";

interface ModeOption {
  mode: GameMode;
  label: string;
  description: string;
  icon: string;
}

const MODES: ModeOption[] = [
  {
    mode: "online",
    label: "Online",
    description: "Play with friends anywhere via the internet",
    icon: "🌐",
  },
  {
    mode: "lan",
    label: "LAN",
    description: "Play on the same Wi-Fi network",
    icon: "📡",
  },
  {
    mode: "local",
    label: "Local",
    description: "Pass-and-play on a single device",
    icon: "📱",
  },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (mode: GameMode) => void;
  title?: string;
}

export function ModePickerModal({
  visible,
  onClose,
  onSelect,
  title = "Choose Mode",
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[commonStyles.frostedCard, styles.sheet]}>
              <Text style={styles.title}>{title}</Text>
              {MODES.map((option) => (
                <Pressable
                  key={option.mode}
                  style={({ pressed }) => [
                    styles.option,
                    pressed && styles.optionPressed,
                  ]}
                  onPress={() => onSelect(option.mode)}
                  accessibilityRole="button"
                  accessibilityLabel={`${option.label}: ${option.description}`}
                >
                  <Text style={styles.optionIcon}>{option.icon}</Text>
                  <View style={styles.optionText}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    <Text style={styles.optionDesc}>{option.description}</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
              <Pressable
                style={styles.cancelBtn}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderRadius: 24,
    paddingBottom: spacing.xl,
    margin: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: spacing.md,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 12,
    minHeight: 60,
    gap: spacing.md,
  },
  optionPressed: {
    backgroundColor: "rgba(131, 17, 212, 0.15)",
  },
  optionIcon: {
    fontSize: 28,
    width: 36,
    textAlign: "center",
  },
  optionText: {
    flex: 1,
  },
  optionLabel: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
  optionDesc: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  chevron: {
    color: colors.textMuted,
    fontSize: 22,
    fontWeight: "300",
  },
  cancelBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
  },
});
