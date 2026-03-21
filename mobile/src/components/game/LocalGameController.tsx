// LocalGameController — drives the pass-the-phone flow for local mode.
//
// Sits between the game screens and LocalAdapter. It manages which
// player currently "holds the phone" and renders either:
//   • A PrivatePeekScreen (card distribution, ability phase)
//   • A per-player voting view (public voting, mafia voting)
//   • The normal phase UI once all per-player turns are complete
//
// The controller does NOT replace PhaseRouter — it wraps it and intercepts
// phases that require pass-the-phone sequencing.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { GamePhase, GameState } from "@mafia/engine";
import type { PlayerInfo } from "../../adapters/types";
import type { LocalAdapter } from "../../adapters/local-adapter";
import { PrivatePeekScreen } from "../../screens/PrivatePeekScreen";
import { VoteGrid } from "./VoteGrid";
import { colors, fontSize, spacing } from "../../theme";

// ── Types ─────────────────────────────────────────────────────────────────────

interface LocalFlowState {
  /** Which pass-the-phone sub-step we're in, or null when not in a per-player turn */
  turnIndex: number | null;
  /** The ordered list of player indices for the current phase */
  turnOrder: number[];
  /** True once all per-player turns are done and we show the "confirm" owner screen */
  awaitingConfirm: boolean;
}

interface Props {
  adapter: LocalAdapter;
  /** Called when the controller wants to render the normal phase UI (owner confirm, etc.) */
  children: (ctx: LocalControllerContext) => React.ReactNode;
}

export interface LocalControllerContext {
  gameState: GameState;
  playerStates: PlayerInfo[];
  /** True when the controller is handling pass-the-phone turns (children should be hidden) */
  isPassingPhone: boolean;
  /** Owner-facing action: confirm public voting results */
  onConfirmPublicVoting: () => Promise<void>;
  /** Owner-facing action: confirm mafia voting results */
  onConfirmMafiaVoting: () => Promise<void>;
  /** Owner-facing action: advance phase (skip/discussion/etc.) */
  onSkipPhase: () => Promise<void>;
  /** Sheikh investigation result from this round (faction string), null if not yet used */
  sheikhResult: { targetId: string; faction: "mafia" | "citizens" } | null;
}

// ── Helper ────────────────────────────────────────────────────────────────────

function buildTurnOrder(
  phase: GamePhase,
  players: PlayerInfo[],
): number[] {
  switch (phase) {
    case "cardDistribution":
      // All players peek their role
      return players.map((_, i) => i);

    case "publicVoting":
      // All alive players cast a vote
      return players
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.isAlive)
        .map(({ i }) => i);

    case "mafiaVoting":
      // Only alive mafia members vote
      return players
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.isAlive && p.role === "mafia")
        .map(({ i }) => i);

    case "abilityPhase":
      // Sheikh first, then girl
      return players
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.isAlive && (p.role === "sheikh" || p.role === "girl"))
        .sort((a, b) => {
          const order = { sheikh: 0, girl: 1 } as Record<string, number>;
          return (order[a.p.role ?? ""] ?? 2) - (order[b.p.role ?? ""] ?? 2);
        })
        .map(({ i }) => i);

    default:
      return [];
  }
}

function needsPassThePhone(phase: GamePhase): boolean {
  return (
    phase === "cardDistribution" ||
    phase === "publicVoting" ||
    phase === "mafiaVoting" ||
    phase === "abilityPhase"
  );
}

// ── Per-player voting view ─────────────────────────────────────────────────────

interface VoteTurnProps {
  voterName: string;
  phase: "publicVoting" | "mafiaVoting";
  candidates: Array<{ id: string; name: string }>;
  onVoted: (targetId: string | null) => void;
}

function VoteTurnView({ voterName, phase, candidates, onVoted }: VoteTurnProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const isMafia = phase === "mafiaVoting";

  const handleConfirm = () => {
    if (confirmed) return;
    setConfirmed(true);
    onVoted(selectedId);
  };

  const handleSkip = () => {
    if (confirmed) return;
    setSkipped(true);
    setSelectedId(null);
  };

  const canConfirm = selectedId != null || skipped;
  const accentColor = isMafia ? colors.mafia : colors.primary;

  return (
    <SafeAreaView style={vtStyles.container}>
      <View style={vtStyles.header}>
        <Text style={vtStyles.passText}>
          {isMafia ? "Mafia vote — pass to" : "Voting — pass to"}
        </Text>
        <Text style={vtStyles.voterName}>{voterName}</Text>
      </View>

      {!confirmed ? (
        <>
          <View style={vtStyles.grid}>
            <VoteGrid
              candidates={candidates}
              selectedId={selectedId}
              onVote={(id) => {
                setSelectedId(id);
                setSkipped(false);
              }}
              onSkip={handleSkip}
              skipped={skipped}
            />
          </View>

          <TouchableOpacity
            style={[vtStyles.confirmBtn, { backgroundColor: accentColor }, !canConfirm && vtStyles.btnDisabled]}
            onPress={handleConfirm}
            disabled={!canConfirm}
            activeOpacity={0.85}
          >
            <Text style={vtStyles.confirmText}>
              {isMafia ? "Confirm Elimination" : "Confirm Vote"}
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={vtStyles.doneWrap}>
          <Text style={vtStyles.doneText}>Vote recorded</Text>
          <Text style={vtStyles.doneHint}>Pass the phone back to the host</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const vtStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    alignItems: "center",
  },
  passText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  voterName: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "800",
  },
  grid: {
    flex: 1,
  },
  confirmBtn: {
    margin: spacing.md,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  confirmText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  doneWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  doneText: {
    color: colors.success,
    fontSize: fontSize.xl,
    fontWeight: "700",
  },
  doneHint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
});

// ── Per-player ability view ───────────────────────────────────────────────────

interface AbilityTurnProps {
  actorName: string;
  role: "sheikh" | "girl";
  candidates: Array<{ id: string; name: string }>;
  onActed: (targetId: string) => void;
}

function AbilityTurnView({ actorName, role, candidates, onActed }: AbilityTurnProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const label = role === "sheikh" ? "Sheikh — investigate" : "Girl — protect";
  const color = role === "sheikh" ? "#f59e0b" : "#ec4899";

  const handleConfirm = () => {
    if (!selectedId || confirmed) return;
    setConfirmed(true);
    onActed(selectedId);
  };

  return (
    <SafeAreaView style={abStyles.container}>
      <View style={abStyles.header}>
        <Text style={[abStyles.roleLabel, { color }]}>{label}</Text>
        <Text style={abStyles.actorName}>{actorName}</Text>
        <Text style={abStyles.instruction}>
          {role === "sheikh" ? "Choose a player to investigate" : "Choose a player to protect"}
        </Text>
      </View>

      {!confirmed ? (
        <>
          <View style={abStyles.grid}>
            <VoteGrid
              candidates={candidates}
              selectedId={selectedId}
              onVote={setSelectedId}
            />
          </View>
          <TouchableOpacity
            style={[abStyles.confirmBtn, { backgroundColor: color }, !selectedId && abStyles.btnDisabled]}
            onPress={handleConfirm}
            disabled={!selectedId}
            activeOpacity={0.85}
          >
            <Text style={abStyles.confirmText}>
              {role === "sheikh" ? "Investigate" : "Protect"}
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={abStyles.doneWrap}>
          <Text style={[abStyles.doneText, { color }]}>
            {role === "sheikh" ? "Investigation complete" : "Protection set"}
          </Text>
          <Text style={abStyles.doneHint}>Pass the phone back to the host</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const abStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    alignItems: "center",
  },
  roleLabel: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
  },
  actorName: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "800",
    marginBottom: spacing.sm,
  },
  instruction: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  grid: {
    flex: 1,
  },
  confirmBtn: {
    margin: spacing.md,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  btnDisabled: {
    opacity: 0.4,
  },
  confirmText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  doneWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  doneText: {
    fontSize: fontSize.xl,
    fontWeight: "700",
  },
  doneHint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
});

// ── Main controller ────────────────────────────────────────────────────────────

export function LocalGameController({ adapter, children }: Props) {
  const [gameState, setGameState] = useState<GameState>(adapter.getGameState());
  const [playerStates, setPlayerStates] = useState<PlayerInfo[]>(adapter.getPlayerStates().map((p, i) => ({
    id: p.id,
    userId: p.id,
    name: adapter.getPlayerName(i),
    role: p.role,
    isAlive: p.isAlive,
  })));

  // Pass-the-phone flow state
  const [flow, setFlow] = useState<LocalFlowState>({
    turnIndex: null,
    turnOrder: [],
    awaitingConfirm: false,
  });

  // Track which phase we initialized the flow for, to avoid re-triggering
  const flowPhaseRef = useRef<GamePhase | null>(null);

  // Subscribe to adapter
  useEffect(() => {
    const unsubState = adapter.subscribeGameState((s) => setGameState(s));
    const unsubPlayers = adapter.subscribePlayers((p) => setPlayerStates(p));
    return () => {
      unsubState();
      unsubPlayers();
    };
  }, [adapter]);

  // When phase changes, initialize the pass-the-phone flow
  useEffect(() => {
    const phase = gameState.phase;

    if (!needsPassThePhone(phase)) {
      flowPhaseRef.current = null;
      setFlow({ turnIndex: null, turnOrder: [], awaitingConfirm: false });
      return;
    }

    // Only initialize once per phase entry
    if (flowPhaseRef.current === phase) return;
    flowPhaseRef.current = phase;

    const order = buildTurnOrder(phase, playerStates);
    if (order.length === 0) {
      // Nothing to do — skip straight to confirm
      setFlow({ turnIndex: null, turnOrder: [], awaitingConfirm: true });
    } else {
      setFlow({ turnIndex: 0, turnOrder: order, awaitingConfirm: false });
    }
  }, [gameState.phase, playerStates]);

  // ── Turn completion ───────────────────────────────────────────────────────

  const advanceTurn = useCallback(() => {
    setFlow((prev) => {
      const next = (prev.turnIndex ?? -1) + 1;
      if (next >= prev.turnOrder.length) {
        return { ...prev, turnIndex: null, awaitingConfirm: true };
      }
      return { ...prev, turnIndex: next };
    });
  }, []);

  // ── Voting handlers ───────────────────────────────────────────────────────

  const handlePublicVoted = useCallback(
    async (voterIdx: number, targetId: string | null) => {
      const voter = playerStates[voterIdx];
      if (!voter) return;
      adapter.setCurrentVoter(voter.id);
      if (targetId) {
        await adapter.castPublicVote(targetId);
      } else {
        await adapter.skipPublicVote();
      }
      advanceTurn();
    },
    [adapter, playerStates, advanceTurn],
  );

  const handleMafiaVoted = useCallback(
    async (voterIdx: number, targetId: string | null) => {
      const voter = playerStates[voterIdx];
      if (!voter) return;
      adapter.setCurrentVoter(voter.id);
      if (targetId) {
        await adapter.castMafiaVote(targetId);
      }
      // mafia can choose not to vote — we still advance turn
      advanceTurn();
    },
    [adapter, playerStates, advanceTurn],
  );

  const handleSheikhActed = useCallback(
    async (actorIdx: number, targetId: string) => {
      await adapter.useSheikhAbility(targetId);
      advanceTurn();
    },
    [adapter, advanceTurn],
  );

  const handleGirlActed = useCallback(
    async (actorIdx: number, targetId: string) => {
      await adapter.useGirlAbility(targetId);
      advanceTurn();
    },
    [adapter, advanceTurn],
  );

  // ── Owner actions ─────────────────────────────────────────────────────────

  const onConfirmPublicVoting = useCallback(async () => {
    setFlow({ turnIndex: null, turnOrder: [], awaitingConfirm: false });
    await adapter.confirmPublicVoting();
  }, [adapter]);

  const onConfirmMafiaVoting = useCallback(async () => {
    setFlow({ turnIndex: null, turnOrder: [], awaitingConfirm: false });
    await adapter.confirmMafiaVoting();
  }, [adapter]);

  const onSkipPhase = useCallback(async () => {
    setFlow({ turnIndex: null, turnOrder: [], awaitingConfirm: false });
    await adapter.skipPhase();
  }, [adapter]);

  // ── Current turn rendering ────────────────────────────────────────────────

  const renderCurrentTurn = () => {
    const { turnIndex, turnOrder } = flow;
    if (turnIndex === null) return null;

    const playerIdx = turnOrder[turnIndex];
    const player = playerStates[playerIdx];
    if (!player) return null;

    const playerName = adapter.getPlayerName(playerIdx);
    const phase = gameState.phase;

    if (phase === "cardDistribution") {
      const { role, mafiaTeammates } = adapter.getPlayerRole(playerIdx);
      return (
        <PrivatePeekScreen
          playerName={playerName}
          role={role}
          mafiaTeammates={mafiaTeammates}
          onDone={advanceTurn}
        />
      );
    }

    if (phase === "publicVoting") {
      // Candidates = all alive players except the voter
      const candidates = playerStates
        .map((p, i) => ({ p, i }))
        .filter(({ p, i }) => p.isAlive && i !== playerIdx)
        .map(({ p, i }) => ({ id: p.id, name: adapter.getPlayerName(i) }));

      return (
        <VoteTurnView
          voterName={playerName}
          phase="publicVoting"
          candidates={candidates}
          onVoted={(targetId) => handlePublicVoted(playerIdx, targetId)}
        />
      );
    }

    if (phase === "mafiaVoting") {
      // Candidates = all alive non-mafia players
      const candidates = playerStates
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.isAlive && p.role !== "mafia")
        .map(({ p, i }) => ({ id: p.id, name: adapter.getPlayerName(i) }));

      return (
        <VoteTurnView
          voterName={playerName}
          phase="mafiaVoting"
          candidates={candidates}
          onVoted={(targetId) => handleMafiaVoted(playerIdx, targetId)}
        />
      );
    }

    if (phase === "abilityPhase") {
      if (player.role === "sheikh") {
        const candidates = playerStates
          .map((p, i) => ({ p, i }))
          .filter(({ p, i }) => p.isAlive && i !== playerIdx)
          .map(({ p, i }) => ({ id: p.id, name: adapter.getPlayerName(i) }));

        return (
          <AbilityTurnView
            actorName={playerName}
            role="sheikh"
            candidates={candidates}
            onActed={(targetId) => handleSheikhActed(playerIdx, targetId)}
          />
        );
      }

      if (player.role === "girl") {
        const candidates = playerStates
          .map((p, i) => ({ p, i }))
          .filter(({ p }) => p.isAlive)
          .map(({ p, i }) => ({ id: p.id, name: adapter.getPlayerName(i) }));

        return (
          <AbilityTurnView
            actorName={playerName}
            role="girl"
            candidates={candidates}
            onActed={(targetId) => handleGirlActed(playerIdx, targetId)}
          />
        );
      }
    }

    return null;
  };

  // ── Context for children ──────────────────────────────────────────────────

  const ctx = useMemo<LocalControllerContext>(
    () => ({
      gameState,
      playerStates,
      isPassingPhone: flow.turnIndex !== null,
      onConfirmPublicVoting,
      onConfirmMafiaVoting,
      onSkipPhase,
      sheikhResult: adapter.getSheikhResult(),
    }),
    [gameState, playerStates, flow.turnIndex, onConfirmPublicVoting, onConfirmMafiaVoting, onSkipPhase, adapter],
  );

  // ── Render ────────────────────────────────────────────────────────────────

  const currentTurn = renderCurrentTurn();

  return (
    <View style={styles.container}>
      {/* Normal game UI (visible when no pass-the-phone turn is active) */}
      {children(ctx)}

      {/* Fullscreen modal for each player's private turn */}
      <Modal
        visible={currentTurn !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
      >
        {currentTurn}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
