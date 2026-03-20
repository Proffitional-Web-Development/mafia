import { useState } from "react";
import { SafeAreaView, StyleSheet, TouchableOpacity, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { PhaseHeader } from "../components/game/PhaseHeader";
import { PhaseRouter } from "../components/game/PhaseRouter";
import type { GamePhase } from "../components/game/PhaseHeader";
import type { PlayerData } from "../components/game/PlayerCircle";
import type { VoteCandidate } from "../components/game/VoteGrid";
import { ChatDrawer } from "../components/game/ChatDrawer";
import type { ChatMessageData } from "../components/game/ChatMessage";

type Props = NativeStackScreenProps<RootStackParamList, "Game">;

// ---------------------------------------------------------------------------
// Hardcoded placeholder game state for development / design review
// ---------------------------------------------------------------------------
const MY_PLAYER_ID = "p1";

const ALL_PLAYERS: PlayerData[] = [
  { id: "p1", name: "You", isAlive: true, isCurrentPlayer: true },
  { id: "p2", name: "Alice", isAlive: true },
  { id: "p3", name: "Bob", isAlive: true },
  { id: "p4", name: "Carol", isAlive: false },
  { id: "p5", name: "Dave", isAlive: true },
  { id: "p6", name: "Eve", isAlive: true },
];

const ALIVE_PLAYERS = ALL_PLAYERS.filter((p) => p.isAlive);

const VOTE_CANDIDATES: VoteCandidate[] = ALIVE_PLAYERS.filter((p) => p.id !== MY_PLAYER_ID).map(
  (p) => ({ id: p.id, name: p.name, voteCount: Math.floor(Math.random() * 3) }),
);

const PHASES: GamePhase[] = [
  "cardDistribution",
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
  "finished",
];

const PLACEHOLDER_MESSAGES: ChatMessageData[] = [
  {
    id: "m1",
    senderId: "p2",
    senderName: "Alice",
    text: "I think Bob is suspicious...",
    timestamp: Date.now() - 120000,
  },
  {
    id: "m2",
    senderId: "p3",
    senderName: "Bob",
    text: "Trust me, I'm innocent",
    timestamp: Date.now() - 90000,
    isTemplate: true,
  },
  {
    id: "m3",
    senderId: "p5",
    senderName: "Dave",
    text: "Ya Batl",
    timestamp: Date.now() - 60000,
    isVoiceClip: true,
    voiceClipKey: "ya_patl",
  },
  {
    id: "m4",
    senderId: "anon",
    senderName: "anon",
    text: "Target Alice tonight",
    timestamp: Date.now() - 30000,
    isAnonymous: true,
  },
];

export function GameScreen({ route }: Props) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const phase = PHASES[phaseIndex];
  const deadline = Date.now() + 2 * 60 * 1000; // 2 min from now

  const nextPhase = () => setPhaseIndex((i) => Math.min(i + 1, PHASES.length - 1));
  const prevPhase = () => setPhaseIndex((i) => Math.max(i - 1, 0));

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageData[]>(PLACEHOLDER_MESSAGES);
  const [unread, setUnread] = useState(2);

  const handleOpenChat = () => {
    setChatOpen(true);
    setUnread(0);
  };

  const handleSend = (text: string, _channel: "public" | "mafia", isTemplate?: boolean) => {
    const msg: ChatMessageData = {
      id: `m${Date.now()}`,
      senderId: MY_PLAYER_ID,
      senderName: "You",
      text,
      timestamp: Date.now(),
      isTemplate: isTemplate ?? false,
    };
    setMessages((prev) => [msg, ...prev]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <PhaseHeader phase={phase} deadline={deadline} round={1} />

      <View style={styles.content}>
        <PhaseRouter
          phase={phase}
          deadline={deadline}
          round={1}
          myPlayerId={MY_PLAYER_ID}
          myRole="sheikh"
          isMafia={false}
          isOwner
          allPlayers={ALL_PLAYERS}
          alivePlayers={ALIVE_PLAYERS}
          voteCandidates={VOTE_CANDIDATES}
          mafiaVoteCandidates={VOTE_CANDIDATES}
          mafiaTeammates={[]}
          onReady={nextPhase}
          onSkipDiscussion={nextPhase}
          onPublicVote={(_id, _skip) => {}}
          onConfirmPublicResults={nextPhase}
          onInvestigate={async (_id) => "citizens"}
          onProtect={(_id) => {}}
          onMafiaVote={(_id, _skip) => {}}
          eliminated={{
            id: "p4",
            name: "Carol",
            role: "mafia",
          }}
          isBoyEliminated={false}
          onBoyRevenge={(_id) => {}}
          onSkipRevenge={() => {}}
          playerResults={ALL_PLAYERS.map((p) => ({ ...p, role: "citizen" as const }))}
          winnerFaction="citizens"
          onPlayAgain={() => setPhaseIndex(0)}
          onLeave={() => {}}
        />
      </View>

      {/* Dev phase switcher — remove in production */}
      <View style={styles.devBar}>
        <TouchableOpacity style={styles.devBtn} onPress={prevPhase}>
          <Text style={styles.devBtnText}>◀</Text>
        </TouchableOpacity>
        <Text style={styles.devPhaseLabel}>{phase}</Text>
        <TouchableOpacity style={styles.devBtn} onPress={nextPhase}>
          <Text style={styles.devBtnText}>▶</Text>
        </TouchableOpacity>
      </View>

      {/* Chat FAB */}
      <TouchableOpacity style={styles.chatFab} onPress={handleOpenChat} activeOpacity={0.8}>
        <Text style={styles.chatFabIcon}>💬</Text>
        {unread > 0 && (
          <View style={styles.fabBadge}>
            <Text style={styles.fabBadgeText}>{unread > 9 ? "9+" : unread}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Chat Drawer */}
      <ChatDrawer
        visible={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={messages}
        myPlayerId={MY_PLAYER_ID}
        isMafia={false}
        canChat
        onSend={handleSend}
        unreadCount={unread}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flex: 1,
  },
  // dev phase switcher
  devBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: "rgba(131,17,212,0.3)",
    backgroundColor: "rgba(131,17,212,0.06)",
  },
  devBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  devBtnText: {
    color: colors.primary,
    fontSize: fontSize.lg,
  },
  devPhaseLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: "600",
  },
  // chat FAB
  chatFab: {
    position: "absolute",
    bottom: spacing.xl + spacing.lg,
    right: spacing.md,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  chatFabIcon: {
    fontSize: 22,
  },
  fabBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    backgroundColor: colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  fabBadgeText: {
    color: colors.textPrimary,
    fontSize: 9,
    fontWeight: "800",
  },
});
