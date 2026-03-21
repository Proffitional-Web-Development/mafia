import { useState, useEffect, useCallback, useMemo } from "react";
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
import { useAdapter } from "../providers/AdapterProvider";
import type { GameState, PlayerInfo, ChatMessage, VoteInfo } from "../adapters/types";
import { usePhaseSounds } from "../audio/usePhaseSounds";

type Props = NativeStackScreenProps<RootStackParamList, "Game">;

/** Map adapter PlayerInfo to the UI PlayerData shape. */
function toPlayerData(p: PlayerInfo, myPlayerId: string | null): PlayerData {
  return {
    id: p.id,
    name: p.name,
    isAlive: p.isAlive,
    isCurrentPlayer: p.id === myPlayerId,
  };
}

/** Map adapter ChatMessage to the UI ChatMessageData shape. */
function toChatMessageData(m: ChatMessage): ChatMessageData {
  return {
    id: m.id,
    senderId: m.senderId,
    senderName: m.senderName,
    text: m.content,
    timestamp: m.timestamp,
    isAnonymous: m.isAnonymous,
    isTemplate: m.templateKey != null,
  };
}

export function GameScreen({ route }: Props) {
  const { mode } = route.params;
  const adapter = useAdapter();

  // ── Adapter state ──────────────────────────────────────────────────────────
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [votes, setVotes] = useState<VoteInfo[]>([]);
  const [rawMessages, setRawMessages] = useState<ChatMessage[]>([]);

  const myPlayerId = adapter.getMyPlayerId();

  useEffect(() => {
    const unsubs = [
      adapter.subscribeGameState(setGameState),
      adapter.subscribePlayers(setPlayers),
      adapter.subscribeVotes(setVotes),
      adapter.subscribeChat(setRawMessages),
    ];
    return () => unsubs.forEach((u) => u());
  }, [adapter]);

  // ── Phase sound cues ───────────────────────────────────────────────────────
  usePhaseSounds(gameState?.phase, gameState?.round, true);

  // ── Derived UI data ────────────────────────────────────────────────────────
  const phase = (gameState?.phase ?? "lobby") as GamePhase;
  const round = gameState?.round ?? 1;
  const deadline = undefined; // phaseDeadlineAt not in GameState; phases manage their own timers

  const allPlayers = useMemo(
    () => players.map((p) => toPlayerData(p, myPlayerId)),
    [players, myPlayerId],
  );
  const alivePlayers = useMemo(() => allPlayers.filter((p) => p.isAlive), [allPlayers]);

  /** Build vote counts per candidate from current votes. */
  const voteCandidates = useMemo<VoteCandidate[]>(() => {
    const counts: Record<string, number> = {};
    votes.forEach((v) => {
      if (v.targetId && !v.isSkip) {
        counts[v.targetId] = (counts[v.targetId] ?? 0) + 1;
      }
    });
    return alivePlayers
      .filter((p) => p.id !== myPlayerId)
      .map((p) => ({ id: p.id, name: p.name, voteCount: counts[p.id] ?? 0 }));
  }, [alivePlayers, votes, myPlayerId]);

  const myVote = useMemo(
    () => votes.find((v) => v.voterId === myPlayerId),
    [votes, myPlayerId],
  );

  const myPlayer = useMemo(
    () => players.find((p) => p.id === myPlayerId),
    [players, myPlayerId],
  );
  const myRole = myPlayer?.role ?? "citizen";
  const isMafia = myRole === "mafia";
  // In local mode there's no single owner; treat the first alive player as owner
  const isOwner = mode === "local" ? true : myPlayerId != null;

  const chatMessages = useMemo(
    () => rawMessages.map(toChatMessageData),
    [rawMessages],
  );
  const publicMessages = useMemo(
    () => rawMessages.filter((m) => m.channel === "public").map(toChatMessageData),
    [rawMessages],
  );

  // ── Chat UI state ──────────────────────────────────────────────────────────
  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  // Increment unread count when new messages arrive while chat is closed
  const [prevMsgCount, setPrevMsgCount] = useState(0);
  useEffect(() => {
    if (!chatOpen && publicMessages.length > prevMsgCount) {
      setUnread((n) => n + (publicMessages.length - prevMsgCount));
    }
    setPrevMsgCount(publicMessages.length);
  }, [publicMessages.length, chatOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenChat = useCallback(() => {
    setChatOpen(true);
    setUnread(0);
  }, []);

  const handleSend = useCallback(
    (text: string, channel: "public" | "mafia") => {
      adapter.sendChat(channel, text).catch(() => {});
    },
    [adapter],
  );

  // ── Action callbacks ───────────────────────────────────────────────────────
  const handlePublicVote = useCallback(
    (targetId: string | null, isSkip: boolean) => {
      if (isSkip || targetId == null) {
        adapter.skipPublicVote().catch(() => {});
      } else {
        adapter.castPublicVote(targetId).catch(() => {});
      }
    },
    [adapter],
  );

  const handleMafiaVote = useCallback(
    (targetId: string | null, isSkip: boolean) => {
      if (isSkip || targetId == null) {
        adapter.confirmMafiaVoting().catch(() => {});
      } else {
        adapter.castMafiaVote(targetId).catch(() => {});
      }
    },
    [adapter],
  );

  const handleReady = useCallback(() => adapter.skipPhase().catch(() => {}), [adapter]);
  const handleSkipDiscussion = useCallback(() => adapter.skipPhase().catch(() => {}), [adapter]);
  const handleConfirmPublicResults = useCallback(
    () => adapter.confirmPublicVoting().catch(() => {}),
    [adapter],
  );
  const handleInvestigate = useCallback(
    async (targetId: string) => {
      await adapter.useSheikhAbility(targetId);
      return "citizens" as const; // actual result will arrive via subscription
    },
    [adapter],
  );
  const handleProtect = useCallback(
    (targetId: string) => adapter.useGirlAbility(targetId).catch(() => {}),
    [adapter],
  );
  const handleBoyRevenge = useCallback(
    (targetId: string) => adapter.useBoyRevenge(targetId).catch(() => {}),
    [adapter],
  );
  const handleSkipRevenge = useCallback(
    () => adapter.confirmAbilityAction().catch(() => {}),
    [adapter],
  );

  // ── Dev phase switcher state (DEV only) ───────────────────────────────────
  const DEV_PHASES: GamePhase[] = [
    "cardDistribution",
    "discussion",
    "publicVoting",
    "abilityPhase",
    "mafiaVoting",
    "resolution",
    "finished",
  ];
  const [devPhaseIndex, setDevPhaseIndex] = useState(0);
  const devPhase = DEV_PHASES[devPhaseIndex];

  // In production use real phase; in dev allow override when adapter has no state yet
  const displayPhase = gameState != null ? phase : devPhase;

  return (
    <SafeAreaView style={styles.screen}>
      <PhaseHeader phase={displayPhase} deadline={deadline} round={round} />

      <View style={styles.content}>
        <PhaseRouter
          phase={displayPhase}
          deadline={deadline}
          round={round}
          myPlayerId={myPlayerId ?? ""}
          myRole={myRole}
          isMafia={isMafia}
          isOwner={isOwner}
          allPlayers={allPlayers}
          alivePlayers={alivePlayers}
          voteCandidates={voteCandidates}
          mafiaVoteCandidates={voteCandidates}
          mafiaTeammates={[]}
          onReady={handleReady}
          onSkipDiscussion={handleSkipDiscussion}
          onPublicVote={handlePublicVote}
          onConfirmPublicResults={handleConfirmPublicResults}
          existingVoteId={myVote?.targetId ?? null}
          existingSkip={myVote?.isSkip}
          onInvestigate={handleInvestigate}
          onProtect={handleProtect}
          onMafiaVote={handleMafiaVote}
          eliminated={null}
          isBoyEliminated={false}
          onBoyRevenge={handleBoyRevenge}
          onSkipRevenge={handleSkipRevenge}
          playerResults={allPlayers.map((p) => ({ ...p, role: myPlayer?.role ?? "citizen" }))}
          winnerFaction={gameState?.winner ?? "citizens"}
          onPlayAgain={() => adapter.startGame().catch(() => {})}
          onLeave={() => adapter.leaveRoom().catch(() => {})}
        />
      </View>

      {__DEV__ && (
        <View style={styles.devBar}>
          <TouchableOpacity
            style={styles.devBtn}
            onPress={() => setDevPhaseIndex((i) => Math.max(i - 1, 0))}
          >
            <Text style={styles.devBtnText}>◀</Text>
          </TouchableOpacity>
          <Text style={styles.devPhaseLabel}>{displayPhase}</Text>
          <TouchableOpacity
            style={styles.devBtn}
            onPress={() => setDevPhaseIndex((i) => Math.min(i + 1, DEV_PHASES.length - 1))}
          >
            <Text style={styles.devBtnText}>▶</Text>
          </TouchableOpacity>
        </View>
      )}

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
        messages={chatMessages}
        myPlayerId={myPlayerId ?? ""}
        isMafia={isMafia}
        canChat={adapter.capabilities.chat}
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
