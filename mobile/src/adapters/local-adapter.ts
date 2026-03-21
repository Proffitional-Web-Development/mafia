// LocalAdapter — in-memory game engine for single-device pass-the-phone play.
// Implements the full GameAdapter interface using @mafia/engine functions directly.

import type { GameAdapter, ModeConfig, PlayerInfo, ChatMessage, VoteInfo, RoomInfo } from "./types";
import {
  buildRoleList,
  shuffleArray,
  getNextPhase,
  getWinnerFaction,
  getAliveCounts,
  shouldSkipAbilityPhase,
  resolvePublicVoting,
  resolveMafiaVoting,
  checkGirlProtection,
  isBoyRevengeEligible,
  isAbilityPhaseComplete,
  toFaction,
  type GameState,
  type PlayerState,
  type RoomSettings,
  type Vote,
  type AbilityAction,
  type PlayerRole,
  type Faction,
} from "@mafia/engine";

type Callback<T> = (data: T) => void;

export class LocalAdapter implements GameAdapter {
  private settings: RoomSettings = {
    discussionDuration: 120,
    maxPlayers: 12,
    enableSheikh: true,
    enableGirl: true,
    enableBoy: true,
    memeLevel: "normal",
    isPublic: false,
  };
  private playerNames: string[] = [];
  private gameState: GameState = {
    phase: "lobby",
    round: 0,
    votingSubRound: 0,
    tiedCandidates: [],
  };
  private playerStates: PlayerState[] = [];
  private votes: Vote[] = [];
  private actions: AbilityAction[] = [];
  private lastEliminatedId: string | null = null;

  // Pass-the-phone: tracks which player is currently acting
  private currentVoterId: string = "";

  // Subscription callback sets
  private stateCallbacks: Set<Callback<GameState>> = new Set();
  private playerCallbacks: Set<Callback<PlayerInfo[]>> = new Set();
  private voteCallbacks: Set<Callback<VoteInfo[]>> = new Set();
  private roomCallbacks: Set<Callback<RoomInfo>> = new Set();

  capabilities = { voice: false, push: false, chat: false, reactions: false };

  getMyPlayerId(): string | null {
    // Local mode is pass-the-phone; there is no single "my player".
    return null;
  }

  // ── Connection ────────────────────────────────────────────────────────────

  async connect(config: Extract<ModeConfig, { mode: "local" }>): Promise<void> {
    this.playerNames = config.playerNames;
  }

  async disconnect(): Promise<void> {
    // no-op
  }

  onConnectionLost(_handler: () => void): void {
    // no-op — local mode never loses connection
  }

  async reconnect(): Promise<void> {
    // no-op
  }

  // ── Room ──────────────────────────────────────────────────────────────────

  async createRoom(settings: Partial<RoomSettings>): Promise<string> {
    this.settings = { ...this.settings, ...settings };
    return "LOCAL";
  }

  async joinRoom(_code: string, _password?: string): Promise<void> {
    // no-op
  }

  async leaveRoom(): Promise<void> {
    // no-op
  }

  async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    this.settings = { ...this.settings, ...settings };
  }

  async kickPlayer(_playerId: string): Promise<void> {
    // not supported in local mode
  }

  // ── Game flow ─────────────────────────────────────────────────────────────

  async startGame(): Promise<void> {
    const roles = shuffleArray(
      buildRoleList(this.playerNames.length, {
        mafiaCount: this.settings.customMafiaCount,
        enabledRoles: {
          sheikh: this.settings.enableSheikh,
          girl: this.settings.enableGirl,
          boy: this.settings.enableBoy,
        },
      }),
    );

    this.playerStates = this.playerNames.map((_, i) => ({
      id: `local-${i}`,
      role: roles[i],
      isAlive: true,
    }));

    this.gameState = {
      phase: "cardDistribution",
      round: 1,
      votingSubRound: 0,
      tiedCandidates: [],
    };

    this.votes = [];
    this.actions = [];
    this.lastEliminatedId = null;
    this.notifyAll();
  }

  async skipPhase(): Promise<void> {
    this.advancePhase();
  }

  // ── Public voting ─────────────────────────────────────────────────────────

  setCurrentVoter(playerId: string): void {
    this.currentVoterId = playerId;
  }

  async castPublicVote(targetId: string): Promise<void> {
    // Remove any existing vote from this voter this sub-round
    this.votes = this.votes.filter((v) => v.voterId !== this.currentVoterId);
    this.votes.push({ voterId: this.currentVoterId, targetId, phase: "publicVoting" });
    this.notifyVotes();
  }

  async skipPublicVote(): Promise<void> {
    this.votes = this.votes.filter((v) => v.voterId !== this.currentVoterId);
    this.votes.push({ voterId: this.currentVoterId, phase: "publicVoting" });
    this.notifyVotes();
  }

  async confirmPublicVoting(): Promise<void> {
    const result = resolvePublicVoting(this.votes, this.gameState.votingSubRound);

    if (result.runoffStarted && result.runoffCandidates) {
      // Stay in publicVoting phase but bump the sub-round
      this.gameState = {
        ...this.gameState,
        votingSubRound: this.gameState.votingSubRound + 1,
        tiedCandidates: result.runoffCandidates,
      };
      this.votes = [];
      this.notifyAll();
      return;
    }

    if (result.eliminated) {
      const player = this.playerStates.find((p) => p.id === result.eliminated);
      if (player) {
        player.isAlive = false;
        player.eliminatedAtRound = this.gameState.round;
        this.lastEliminatedId = player.id;
      }
    } else {
      this.lastEliminatedId = null;
    }

    this.advancePhase();
  }

  // ── Mafia voting ──────────────────────────────────────────────────────────

  async castMafiaVote(targetId: string): Promise<void> {
    this.votes = this.votes.filter((v) => v.voterId !== this.currentVoterId);
    this.votes.push({ voterId: this.currentVoterId, targetId, phase: "mafiaVoting" });
    this.notifyVotes();
  }

  async confirmMafiaVoting(): Promise<void> {
    const result = resolveMafiaVoting(this.votes);

    if (result.eliminated) {
      // Check girl protection
      const girlAction = this.actions.find((a) => a.role === "girl");
      const isProtected = checkGirlProtection(result.eliminated, girlAction);

      if (!isProtected) {
        const player = this.playerStates.find((p) => p.id === result.eliminated);
        if (player) {
          player.isAlive = false;
          player.eliminatedAtRound = this.gameState.round;
          this.lastEliminatedId = player.id;
        }
      } else {
        this.lastEliminatedId = null;
      }
    } else {
      this.lastEliminatedId = null;
    }

    this.advancePhase();
  }

  // ── Abilities ─────────────────────────────────────────────────────────────

  async useSheikhAbility(targetId: string): Promise<void> {
    const target = this.playerStates.find((p) => p.id === targetId);
    if (!target) return;

    const actor = this.playerStates.find((p) => p.role === "sheikh" && p.isAlive);
    if (!actor) return;

    const existing = this.actions.findIndex((a) => a.role === "sheikh");
    const action: AbilityAction = {
      role: "sheikh",
      actorId: actor.id,
      targetId,
      result: toFaction(target.role),
      confirmed: true,
    };

    if (existing >= 0) {
      this.actions[existing] = action;
    } else {
      this.actions.push(action);
    }

    this.checkAbilityPhaseComplete();
  }

  async useGirlAbility(targetId: string): Promise<void> {
    const actor = this.playerStates.find((p) => p.role === "girl" && p.isAlive);
    if (!actor) return;

    const existing = this.actions.findIndex((a) => a.role === "girl");
    const action: AbilityAction = {
      role: "girl",
      actorId: actor.id,
      targetId,
      confirmed: true,
    };

    if (existing >= 0) {
      this.actions[existing] = action;
    } else {
      this.actions.push(action);
    }

    this.checkAbilityPhaseComplete();
  }

  async confirmAbilityAction(): Promise<void> {
    // In local mode abilities are confirmed immediately when used.
    // This method is a no-op but can also be called to force-advance.
    this.advancePhase();
  }

  async useBoyRevenge(targetId: string): Promise<void> {
    const boy = this.playerStates.find((p) => p.role === "boy");
    if (!boy) return;

    if (!isBoyRevengeEligible(boy, this.gameState.round)) return;

    const target = this.playerStates.find((p) => p.id === targetId);
    if (target && target.isAlive) {
      target.isAlive = false;
      target.eliminatedAtRound = this.gameState.round;
    }

    this.advancePhase();
  }

  // ── Chat (no-op in local mode) ────────────────────────────────────────────

  async sendChat(_channel: "public" | "mafia", _text: string, _anonymous?: boolean): Promise<void> {
    // no chat in local mode
  }

  async sendReaction(_emoji: string): Promise<void> {
    // no reactions in local mode
  }

  // ── Subscriptions ─────────────────────────────────────────────────────────

  subscribeGameState(cb: Callback<GameState>): () => void {
    this.stateCallbacks.add(cb);
    cb(this.gameState);
    return () => this.stateCallbacks.delete(cb);
  }

  subscribePlayers(cb: Callback<PlayerInfo[]>): () => void {
    this.playerCallbacks.add(cb);
    cb(this._toPlayerInfos());
    return () => this.playerCallbacks.delete(cb);
  }

  subscribeVotes(cb: Callback<VoteInfo[]>): () => void {
    this.voteCallbacks.add(cb);
    cb(this._toVoteInfos());
    return () => this.voteCallbacks.delete(cb);
  }

  subscribeChat(cb: Callback<ChatMessage[]>): () => void {
    // no chat in local mode — immediately call with empty array
    cb([]);
    return () => {};
  }

  subscribeRoom(cb: Callback<RoomInfo>): () => void {
    this.roomCallbacks.add(cb);
    cb(this._toRoomInfo());
    return () => this.roomCallbacks.delete(cb);
  }

  // ── Local-only helpers ────────────────────────────────────────────────────

  /**
   * Returns the player's role and mafia teammates (if mafia) for the peek screen.
   * Index corresponds to position in the playerNames array passed to connect().
   */
  getPlayerRole(index: number): { role: PlayerRole; mafiaTeammates?: string[] } {
    const player = this.playerStates[index];
    if (!player) throw new Error(`Player index ${index} out of range`);

    const teammates =
      player.role === "mafia"
        ? this.playerStates
            .filter((p) => p.role === "mafia" && p.id !== player.id)
            .map((p) => this.playerNames[parseInt(p.id.split("-")[1], 10)])
        : undefined;

    return { role: player.role, mafiaTeammates: teammates };
  }

  /**
   * Returns the player name at a given index.
   */
  getPlayerName(index: number): string {
    return this.playerNames[index] ?? `Player ${index + 1}`;
  }

  /**
   * Returns a copy of current player states.
   */
  getPlayerStates(): PlayerState[] {
    return [...this.playerStates];
  }

  /**
   * Returns a copy of current game state.
   */
  getGameState(): GameState {
    return { ...this.gameState };
  }

  /**
   * Returns the last eliminated player's ID (set by public/mafia voting confirm).
   */
  getLastEliminatedId(): string | null {
    return this.lastEliminatedId;
  }

  /**
   * Returns the sheikh investigation result for the current round (if available).
   */
  getSheikhResult(): { targetId: string; faction: Faction } | null {
    const action = this.actions.find((a) => a.role === "sheikh" && a.result);
    if (!action || !action.result) return null;
    return { targetId: action.targetId, faction: action.result };
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private checkAbilityPhaseComplete(): void {
    const counts = getAliveCounts(this.playerStates);
    if (isAbilityPhaseComplete(this.actions, counts.hasAliveSheikh, counts.hasAliveGirl)) {
      this.advancePhase();
    }
  }

  private advancePhase(): void {
    const winner = getWinnerFaction(this.playerStates);
    if (winner) {
      this.gameState = { ...this.gameState, phase: "finished", winner };
      this.notifyAll();
      return;
    }

    const current = this.gameState.phase;
    let next = getNextPhase(current);

    // Skip ability phase if no sheikh or girl alive
    if (next === "abilityPhase") {
      const counts = getAliveCounts(this.playerStates);
      if (shouldSkipAbilityPhase(counts)) {
        next = getNextPhase("abilityPhase");
      }
    }

    // Increment round when cycling back to discussion
    const newRound =
      next === "discussion" && current !== "cardDistribution"
        ? this.gameState.round + 1
        : this.gameState.round;

    this.gameState = {
      ...this.gameState,
      phase: next,
      round: newRound,
      votingSubRound: 0,
      tiedCandidates: [],
    };

    this.votes = [];
    this.actions = [];
    this.lastEliminatedId = null;
    this.notifyAll();
  }

  private notifyAll(): void {
    this.stateCallbacks.forEach((cb) => cb({ ...this.gameState }));
    this.playerCallbacks.forEach((cb) => cb(this._toPlayerInfos()));
    this.roomCallbacks.forEach((cb) => cb(this._toRoomInfo()));
  }

  private notifyVotes(): void {
    this.voteCallbacks.forEach((cb) => cb(this._toVoteInfos()));
  }

  private _toPlayerInfos(): PlayerInfo[] {
    return this.playerStates.map((p, i) => ({
      id: p.id,
      userId: p.id,
      name: this.playerNames[i] ?? `Player ${i + 1}`,
      role: p.role,
      isAlive: p.isAlive,
    }));
  }

  private _toVoteInfos(): VoteInfo[] {
    return this.votes.map((v) => ({
      voterId: v.voterId,
      targetId: v.targetId ?? null,
      isSkip: !v.targetId,
    }));
  }

  private _toRoomInfo(): RoomInfo {
    return {
      id: "LOCAL",
      code: "LOCAL",
      ownerId: this.playerStates[0]?.id ?? "",
      status: this.gameState.phase === "lobby"
        ? "waiting"
        : this.gameState.phase === "finished"
          ? "finished"
          : "playing",
      settings: this.settings as unknown as Record<string, unknown>,
    };
  }
}
