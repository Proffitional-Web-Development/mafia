import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { colors, fontSize, spacing } from "../../theme";
import { ChatMessage, type ChatMessageData } from "./ChatMessage";
import { ChatInput } from "./ChatInput";

const DRAWER_WIDTH = Math.min(Dimensions.get("window").width * 0.88, 360);

type Channel = "public" | "mafia";

interface Props {
  visible: boolean;
  onClose: () => void;
  messages: ChatMessageData[];
  mafiaMessages?: ChatMessageData[];
  myPlayerId: string;
  isMafia?: boolean;
  canChat?: boolean;
  chatDisabledReason?: string;
  onSend: (text: string, channel: Channel, isTemplate?: boolean) => void;
  unreadCount?: number;
}

export function ChatDrawer({
  visible,
  onClose,
  messages,
  mafiaMessages = [],
  myPlayerId,
  isMafia,
  canChat = true,
  chatDisabledReason,
  onSend,
  unreadCount = 0,
}: Props) {
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const [channel, setChannel] = useState<Channel>("public");
  const listRef = useRef<FlatList>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.timing(backdropOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(translateX, { toValue: DRAWER_WIDTH, useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.timing(backdropOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
  }, [visible]);

  if (!mounted && !visible) return null;

  const activeMessages = channel === "mafia" ? mafiaMessages : messages;

  const handleSend = (text: string, isTemplate?: boolean) => {
    onSend(text, channel, isTemplate);
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? "auto" : "none"}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
      </TouchableWithoutFeedback>

      {/* Drawer panel */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Chat</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount > 99 ? "99+" : unreadCount}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Channel tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, channel === "public" && styles.tabActive]}
            onPress={() => setChannel("public")}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, channel === "public" && styles.tabTextActive]}>Public</Text>
          </TouchableOpacity>
          {isMafia && (
            <TouchableOpacity
              style={[styles.tab, channel === "mafia" && styles.tabActive]}
              onPress={() => setChannel("mafia")}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, channel === "mafia" && styles.tabTextActive]}>Mafia</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Message list */}
        {activeMessages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No messages yet</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={activeMessages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <ChatMessage
                message={item}
                isOwn={item.senderId === myPlayerId}
              />
            )}
            inverted
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Input */}
        <ChatInput
          onSend={handleSend}
          disabled={!canChat}
          disabledReason={chatDisabledReason}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderLeftColor: colors.frostedBorder,
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.frostedBorder,
    gap: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: "700",
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: "center",
  },
  unreadBadgeText: {
    color: colors.textPrimary,
    fontSize: fontSize.xs - 1,
    fontWeight: "800",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.frostedBorder,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "transparent",
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontStyle: "italic",
  },
});
