import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { colors, fontSize, spacing } from "../../theme";

export interface ChatMessageData {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isAnonymous?: boolean;
  isVoiceClip?: boolean;
  voiceClipKey?: string;
  isTemplate?: boolean;
}

interface Props {
  message: ChatMessageData;
  isOwn: boolean;
  onPlayVoice?: (key: string) => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

function Initials({ name, size = 28 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

export function ChatMessage({ message, isOwn, onPlayVoice }: Props) {
  const { isAnonymous, isVoiceClip, isTemplate, senderName, text, timestamp, voiceClipKey } = message;

  const displayName = isAnonymous ? "MAFIA" : senderName;
  const avatarName = isAnonymous ? "?" : senderName;

  return (
    <View style={[styles.row, isOwn && styles.rowOwn]}>
      {!isOwn && (
        <View style={styles.avatarWrap}>
          <Initials name={avatarName} />
        </View>
      )}

      <View style={[styles.bubble, isOwn && styles.bubbleOwn, isAnonymous && styles.bubbleMafia]}>
        {!isOwn && (
          <View style={styles.header}>
            {isAnonymous ? (
              <View style={styles.mafiaBadge}>
                <Text style={styles.mafiaBadgeText}>MAFIA</Text>
              </View>
            ) : (
              <Text style={styles.senderName}>{displayName}</Text>
            )}
            <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
          </View>
        )}

        {isVoiceClip ? (
          <TouchableOpacity
            style={styles.voiceRow}
            onPress={() => voiceClipKey && onPlayVoice?.(voiceClipKey)}
            activeOpacity={0.7}
          >
            <Text style={styles.playIcon}>▶</Text>
            <Text style={[styles.messageText, styles.voiceLabel]}>{text}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={[styles.messageText, isTemplate && styles.templateText]}>{text}</Text>
        )}

        {isOwn && (
          <Text style={[styles.timestamp, styles.timestampOwn]}>{formatTime(timestamp)}</Text>
        )}
      </View>

      {isOwn && (
        <View style={styles.avatarWrap}>
          <Initials name={senderName} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: spacing.xs / 2,
    paddingHorizontal: spacing.md,
  },
  rowOwn: {
    justifyContent: "flex-end",
  },
  avatarWrap: {
    marginHorizontal: spacing.xs,
    marginBottom: 2,
  },
  avatar: {
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
  bubble: {
    maxWidth: "72%",
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
  },
  bubbleOwn: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 4,
  },
  bubbleMafia: {
    backgroundColor: "rgba(236,19,19,0.15)",
    borderWidth: 1,
    borderColor: "rgba(236,19,19,0.35)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    gap: spacing.xs,
  },
  senderName: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "700",
    flex: 1,
  },
  mafiaBadge: {
    backgroundColor: colors.mafia,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    flex: 1,
  },
  mafiaBadgeText: {
    color: colors.textPrimary,
    fontSize: fontSize.xs - 1,
    fontWeight: "800",
    letterSpacing: 1,
  },
  timestamp: {
    color: colors.textMuted,
    fontSize: fontSize.xs - 1,
  },
  timestampOwn: {
    textAlign: "right",
    marginTop: 2,
    color: "rgba(255,255,255,0.5)",
  },
  messageText: {
    color: colors.textPrimary,
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  templateText: {
    fontStyle: "italic",
    color: colors.textSecondary,
  },
  voiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  playIcon: {
    color: colors.success,
    fontSize: fontSize.md,
  },
  voiceLabel: {
    color: colors.textSecondary,
    fontStyle: "italic",
  },
});
