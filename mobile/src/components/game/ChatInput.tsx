import { useState } from "react";
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from "react-native";
import { colors, fontSize, spacing } from "../../theme";

const MAX_CHARS = 200;

interface Template {
  key: string;
  label: string;
}

const TEMPLATES: Template[] = [
  { key: "suspect", label: "I suspect someone" },
  { key: "trustMe", label: "Trust me, I'm innocent" },
  { key: "waitNextRound", label: "Let's wait for next round" },
  { key: "followMyLead", label: "Follow my lead" },
];

interface Props {
  onSend: (text: string, isTemplate?: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, disabledReason, placeholder }: Props) {
  const [text, setText] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);

  const remaining = MAX_CHARS - text.length;
  const canSend = text.trim().length > 0 && !disabled;

  const handleSend = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };

  const handleTemplate = (tpl: Template) => {
    onSend(tpl.label, true);
    setShowTemplates(false);
  };

  if (disabled) {
    return (
      <View style={styles.disabledBar}>
        <Text style={styles.disabledText}>{disabledReason ?? "Chat is disabled"}</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {showTemplates && (
        <View style={styles.templateList}>
          {TEMPLATES.map((tpl) => (
            <TouchableOpacity
              key={tpl.key}
              style={styles.templateItem}
              onPress={() => handleTemplate(tpl)}
              activeOpacity={0.7}
            >
              <Text style={styles.templateItemText}>{tpl.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.inputRow}>
        <TouchableOpacity
          style={styles.tplButton}
          onPress={() => setShowTemplates((v) => !v)}
          activeOpacity={0.7}
        >
          <Text style={styles.tplButtonText}>{showTemplates ? "✕" : "☰"}</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          value={text}
          onChangeText={(v) => setText(v.slice(0, MAX_CHARS))}
          placeholder={placeholder ?? "Type a message..."}
          placeholderTextColor={colors.textMuted}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
          multiline={false}
        />

        {text.length > MAX_CHARS * 0.75 && (
          <Text style={[styles.charCount, remaining < 20 && styles.charCountWarn]}>
            {remaining}
          </Text>
        )}

        <TouchableOpacity
          style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.8}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    borderTopColor: colors.frostedBorder,
    backgroundColor: colors.surface,
  },
  templateList: {
    borderBottomWidth: 1,
    borderBottomColor: colors.frostedBorder,
  },
  templateItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  templateItemText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontStyle: "italic",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs,
  },
  tplButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
  },
  tplButtonText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
  },
  input: {
    flex: 1,
    height: 40,
    backgroundColor: colors.surfaceLight,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: fontSize.sm,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
  },
  charCount: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    minWidth: 24,
    textAlign: "center",
  },
  charCountWarn: {
    color: colors.error,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.35,
  },
  sendIcon: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
  },
  disabledBar: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.frostedBorder,
    alignItems: "center",
  },
  disabledText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontStyle: "italic",
  },
});
