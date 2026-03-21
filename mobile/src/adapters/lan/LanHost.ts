/**
 * LanHost — runs on the host device and manages the full game lifecycle.
 *
 * Networking: uses react-native-tcp-socket for the TCP server layer.
 * Each message is newline-delimited JSON.
 */

import TcpSocket from "react-native-tcp-socket";

import {
  buildRoleList,
  shuffleArray,
  getAliveCounts,
  getWinnerFaction,
  getNextPhase,
  getDeadlineMs,
  shouldSkipAbilityPhase,
  resolvePublicVoting,
  resolveMafiaVoting,
  type GameState,
  type PlayerState,
  type PlayerRole,
  type RoomSettings,
  type Vote,
  type Faction,
} from "@mafia/engine";

import {
  encodeMessage,
  decodeClientMessage,
  type ClientMessage,
  type HostMessage,
} from "@mafia/engine";

const MAX_CHAT_HISTORY = 500;

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConnectedPlayer {
  id: string;
  displayName: string;
  /** Opaque socket handle — set by the networking layer. */
  socketHandle: unknown;
}

interface ChatMessage {
  channel: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

type AbilityActionState = {
  role: PlayerRole;
  actorId: string;
  targetId?: string;
  result?: Faction;
  confirmed: boolean;
};

// ─── LanHost ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: RoomSettings = {
  discussionDuration: 120,
  maxPlayers: 12,
  enableSheikh: true,
  enableGirl: true,
  enableBoy: true,
  memeLevel: "normal",
  isPublic: false,
  publicVotingDuration: 45,
  abilityPhaseDuration: 30,
  mafiaVotingDuration: 45,
};

export class LanHost {
  private roomCode: string;
  private settings: RoomSettings;
  private players: Map<string, ConnectedPlayer> = new Map();
  private gameState: GameState | null = null;
  private playerStates: Map<string, PlayerState> = new Map();
  private votes: Vote[] = [];
  private abilityActions: AbilityActionState[] = [];
  private boyRevengeTargetId: string | null = null;
  private chatHistory: ChatMessage[] = [];
  private phaseTimer: ReturnType<typeof setTimeout> | null = null;
  private hostPlayerId: string;

  // ─── TCP server state ────────────────────────────────────────────────────────
  private _tcpServer: ReturnType<typeof TcpSocket.createServer> | null = null;
  private _clientSockets: Map<string, ReturnType<typeof TcpSocket.createConnection>> = new Map();
  private _clientBuffers: Map<string, string> = new Map();

  /** Set by networking layer. */
  _socketSend: (playerId: string, data: string) => void = () => {};
  /** Set by networking layer — call when server is ready. */
  _onServerReady: (() => void) | null = null;

  constructor(hostPlayerId: string, hostDisplayName: string) {
    this.roomCode = this._generateRoomCode();
    this.settings = { ...DEFAULT_SETTINGS };
    this.hostPlayerId = hostPlayerId;

    // Register the host as player 0
    this.players.set(hostPlayerId, {
      id: hostPlayerId,
      displayName: hostDisplayName,
      socketHandle: null, // host doesn't have a remote socket
    });
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  getRoomCode(): string {
    return this.roomCode;
  }

  getSettings(): RoomSettings {
    return { ...this.settings };
  }

  getPlayerList(): Array<{ id: string; name: string }> {
    return [...this.players.values()].map((p) => ({ id: p.id, name: p.displayName }));
  }

  /**
   * Start the TCP server on the given port (default 7890).
   * Calls `_onServerReady` once the server is listening.
   */
  start(port: number = 7890): void {
    const server = TcpSocket.createServer((socket) => {
      const playerId = this._onNewConnection(socket);
      this._clientSockets.set(playerId, socket as ReturnType<typeof TcpSocket.createConnection>);
      this._clientBuffers.set(playerId, "");

      socket.on("data", (raw: Buffer | string) => {
        const chunk = typeof raw === "string" ? raw : raw.toString("utf8");
        const prev = this._clientBuffers.get(playerId) ?? "";
        const combined = prev + chunk;
        const lines = combined.split("\n");
        // Last element is an incomplete line (or empty string after a trailing \n)
        this._clientBuffers.set(playerId, lines[lines.length - 1] ?? "");
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i]!.trim();
          if (line.length > 0) {
            this._onRawMessage(playerId, line);
          }
        }
      });

      socket.on("close", () => {
        this._clientSockets.delete(playerId);
        this._clientBuffers.delete(playerId);
        this._onDisconnect(playerId);
      });

      socket.on("error", (err: Error) => {
        console.warn(`[LanHost] Socket error for ${playerId}:`, err.message);
        socket.destroy();
      });
    });

    server.on("error", (err: Error) => {
      console.error("[LanHost] Server error:", err.message);
    });

    server.listen({ port, host: "0.0.0.0", reuseAddress: true }, () => {
      this._onServerReady?.();
    });

    this._tcpServer = server;

    // Wire _socketSend to write newline-delimited data to the client socket
    this._socketSend = (playerId: string, data: string) => {
      const socket = this._clientSockets.get(playerId);
      if (!socket) return;
      try {
        socket.write(data + "\n");
      } catch (err) {
        console.warn(`[LanHost] Failed to send to ${playerId}:`, err);
      }
    };
  }

  stop(): void {
    this._clearPhaseTimer();
    for (const socket of this._clientSockets.values()) {
      try { socket.destroy(); } catch { /* ignore */ }
    }
    this._clientSockets.clear();
    this._clientBuffers.clear();
    if (this._tcpServer) {
      this._tcpServer.close();
      this._tcpServer = null;
    }
  }

  // ─── Entry point from networking layer ──────────────────────────────────────

  /**
   * Call this from the networking layer whenever a raw JSON line arrives
   * from a client socket.
   */
  _onRawMessage(playerId: string, data: string): void {
    let msg: ClientMessage;
    try {
      msg = decodeClientMessage(data);
    } catch {
      this._sendTo(playerId, { type: "error", message: "Invalid message format" });
      return;
    }
    this._handleClientMessage(playerId, msg);
  }

  /**
   * Call this from the networking layer when a new TCP connection arrives.
   * Returns the assigned player ID.
   */
  _onNewConnection(socketHandle: unknown): string {
    const playerId = this._generatePlayerId();
    // Player record will be finalized once "join" message arrives
    this.players.set(playerId, {
      id: playerId,
      displayName: "",
      socketHandle,
    });
    return playerId;
  }

  /**
   * Call this when a socket disconnects.
   */
  _onDisconnect(playerId: string): void {
    const player = this.players.get(playerId);
    if (!player) return;
    this.players.delete(playerId);
    this._broadcast({ type: "playerLeft", playerId });
    // If game is running, mark player as eliminated
    if (this.gameState && this.gameState.phase !== "lobby") {
      const ps = this.playerStates.get(playerId);
      if (ps) {
        ps.isAlive = false;
        this._broadcastGameState();
        this._checkWinCondition();
      }
    }
  }

  // ─── Message dispatch ────────────────────────────────────────────────────────

  private _handleClientMessage(playerId: string, msg: ClientMessage): void {
    switch (msg.type) {
      case "join":
        this._handleJoin(playerId, msg.displayName);
        break;
      case "leave":
        this._onDisconnect(playerId);
        break;
      case "startGame":
        this._handleStartGame(playerId);
        break;
      case "skipPhase":
        this._handleSkipPhase(playerId);
        break;
      case "castPublicVote":
        this._handleCastPublicVote(playerId, msg.targetId);
        break;
      case "skipPublicVote":
        this._handleSkipPublicVote(playerId);
        break;
      case "confirmPublicVoting":
        this._handleConfirmPublicVoting(playerId);
        break;
      case "castMafiaVote":
        this._handleCastMafiaVote(playerId, msg.targetId);
        break;
      case "confirmMafiaVoting":
        this._handleConfirmMafiaVoting(playerId);
        break;
      case "useSheikhAbility":
        this._handleSheikhAbility(playerId, msg.targetId);
        break;
      case "useGirlAbility":
        this._handleGirlAbility(playerId, msg.targetId);
        break;
      case "confirmAbilityAction":
        this._handleConfirmAbility(playerId);
        break;
      case "boyRevenge":
        this._handleBoyRevenge(playerId, msg.targetId);
        break;
      case "kickPlayer":
        this._handleKickPlayer(playerId, msg.playerId);
        break;
      case "updateSettings":
        this._handleUpdateSettings(playerId, msg.settings);
        break;
      case "sendChat":
        this._handleSendChat(playerId, msg.channel, msg.text, msg.anonymous);
        break;
      case "sendReaction":
        this._handleSendReaction(playerId, msg.emoji);
        break;
    }
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  private _handleJoin(playerId: string, displayName: string): void {
    const existing = this.players.get(playerId);
    if (!existing) return;

    // Check room capacity
    if (this.players.size > this.settings.maxPlayers) {
      this._sendTo(playerId, { type: "error", message: "Room is full" });
      return;
    }

    existing.displayName = displayName.slice(0, 24).trim() || "Player";

    this._sendTo(playerId, {
      type: "roomInfo",
      roomCode: this.roomCode,
      settings: this.settings,
      players: this.getPlayerList(),
    });

    this._broadcastExcept(playerId, {
      type: "playerJoined",
      playerId,
      displayName: existing.displayName,
    });
  }

  private _handleStartGame(playerId: string): void {
    if (playerId !== this.hostPlayerId) {
      this._sendTo(playerId, { type: "error", message: "Only the host can start the game" });
      return;
    }
    if (this.gameState && this.gameState.phase !== "lobby") {
      this._sendTo(playerId, { type: "error", message: "Game already in progress" });
      return;
    }

    const playerIds = [...this.players.keys()];
    if (playerIds.length < 4) {
      this._sendTo(playerId, { type: "error", message: "Need at least 4 players" });
      return;
    }

    // Distribute roles
    const roles = shuffleArray(
      buildRoleList(playerIds.length, {
        mafiaCount: this.settings.customMafiaCount,
        enabledRoles: {
          sheikh: this.settings.enableSheikh,
          girl: this.settings.enableGirl,
          boy: this.settings.enableBoy,
        },
      }),
    );

    this.playerStates = new Map();
    playerIds.forEach((id, i) => {
      this.playerStates.set(id, { id, role: roles[i]!, isAlive: true });
    });

    this.gameState = {
      phase: "cardDistribution",
      round: 1,
      votingSubRound: 0,
      tiedCandidates: [],
    };

    this.votes = [];
    this.abilityActions = [];
    this.boyRevengeTargetId = null;

    // Send each player their role privately
    const mafiaIds = playerIds.filter((id) => this.playerStates.get(id)?.role === "mafia");

    for (const [id, ps] of this.playerStates) {
      const roleMsg: HostMessage = {
        type: "yourRole",
        role: ps.role,
        ...(ps.role === "mafia" ? { mafiaTeammates: mafiaIds.filter((m) => m !== id) } : {}),
      };
      this._sendTo(id, roleMsg);
    }

    this._broadcastGameState();
    this._schedulePhaseAdvance();
  }

  private _handleSkipPhase(playerId: string): void {
    if (playerId !== this.hostPlayerId) {
      this._sendTo(playerId, { type: "error", message: "Only the host can skip phases" });
      return;
    }
    this._advancePhase();
  }

  private _handleCastPublicVote(playerId: string, targetId: string): void {
    if (!this._requirePhase(playerId, "publicVoting")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps?.isAlive) return;

    // Remove previous vote
    this.votes = this.votes.filter((v) => v.voterId !== playerId || v.phase !== "publicVoting");
    this.votes.push({ voterId: playerId, targetId, phase: "publicVoting" });
    this._broadcastVotes();
  }

  private _handleSkipPublicVote(playerId: string): void {
    if (!this._requirePhase(playerId, "publicVoting")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps?.isAlive) return;

    this.votes = this.votes.filter((v) => v.voterId !== playerId || v.phase !== "publicVoting");
    this.votes.push({ voterId: playerId, targetId: undefined, phase: "publicVoting" });
    this._broadcastVotes();
  }

  private _handleConfirmPublicVoting(playerId: string): void {
    if (playerId !== this.hostPlayerId) return;
    if (!this._requirePhase(playerId, "publicVoting")) return;
    this._resolvePublicVoting();
  }

  private _handleCastMafiaVote(playerId: string, targetId: string): void {
    if (!this._requirePhase(playerId, "mafiaVoting")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps?.isAlive || ps.role !== "mafia") return;

    this.votes = this.votes.filter((v) => v.voterId !== playerId || v.phase !== "mafiaVoting");
    this.votes.push({ voterId: playerId, targetId, phase: "mafiaVoting" });
    this._broadcastVotes();
  }

  private _handleConfirmMafiaVoting(playerId: string): void {
    if (playerId !== this.hostPlayerId) return;
    if (!this._requirePhase(playerId, "mafiaVoting")) return;
    this._resolveMafiaVoting();
  }

  private _handleSheikhAbility(playerId: string, targetId: string): void {
    if (!this._requirePhase(playerId, "abilityPhase")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps?.isAlive || ps.role !== "sheikh") return;

    const target = this.playerStates.get(targetId);
    const result: Faction = target?.role === "mafia" ? "mafia" : "citizens";

    this._upsertAbilityAction({ role: "sheikh", actorId: playerId, targetId, result, confirmed: false });
    this._sendTo(playerId, { type: "abilityResult", role: "sheikh", result });
  }

  private _handleGirlAbility(playerId: string, targetId: string): void {
    if (!this._requirePhase(playerId, "abilityPhase")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps?.isAlive || ps.role !== "girl") return;

    this._upsertAbilityAction({ role: "girl", actorId: playerId, targetId, confirmed: false });
  }

  private _handleConfirmAbility(playerId: string): void {
    if (!this._requirePhase(playerId, "abilityPhase")) return;
    const action = this.abilityActions.find((a) => a.actorId === playerId);
    if (action) action.confirmed = true;

    // Advance if all alive ability-role players have confirmed
    const allConfirmed = this._allAbilityActorsConfirmed();
    if (allConfirmed) this._advancePhase();
  }

  private _handleBoyRevenge(playerId: string, targetId: string): void {
    if (!this._requirePhase(playerId, "resolution")) return;
    const ps = this.playerStates.get(playerId);
    if (!ps || ps.role !== "boy" || ps.isAlive) return; // Boy must be freshly eliminated

    this.boyRevengeTargetId = targetId;
    const target = this.playerStates.get(targetId);
    if (target) {
      target.isAlive = false;
      target.eliminatedAtRound = this.gameState!.round;
    }
    this._broadcastGameState();
    this._checkWinCondition();
  }

  private _handleKickPlayer(playerId: string, targetId: string): void {
    if (playerId !== this.hostPlayerId) {
      this._sendTo(playerId, { type: "error", message: "Only the host can kick players" });
      return;
    }
    if (targetId === this.hostPlayerId) return;
    this._sendTo(targetId, { type: "kicked" });
    this._onDisconnect(targetId);
  }

  private _handleUpdateSettings(playerId: string, partial: Partial<RoomSettings>): void {
    if (playerId !== this.hostPlayerId) return;
    if (this.gameState && this.gameState.phase !== "lobby") return; // No changes mid-game
    this.settings = { ...this.settings, ...partial };
    // Broadcast updated room info to all
    this._broadcast({
      type: "roomInfo",
      roomCode: this.roomCode,
      settings: this.settings,
      players: this.getPlayerList(),
    });
  }

  private _handleSendChat(playerId: string, channel: string, text: string, anonymous?: boolean): void {
    const player = this.players.get(playerId);
    if (!player) return;

    // Mafia channel — only alive mafia members can participate
    if (channel === "mafia") {
      const ps = this.playerStates.get(playerId);
      if (!ps || ps.role !== "mafia") return;
    }

    const msg: ChatMessage = {
      channel,
      senderId: anonymous ? "anon" : playerId,
      senderName: anonymous ? "Anonymous" : player.displayName,
      text: text.slice(0, 500),
      timestamp: Date.now(),
    };
    this.chatHistory.push(msg);
    if (this.chatHistory.length > MAX_CHAT_HISTORY) {
      this.chatHistory = this.chatHistory.slice(-MAX_CHAT_HISTORY);
    }

    const hostMsg: HostMessage = {
      type: "chatMessage",
      ...msg,
    };

    if (channel === "mafia") {
      // Send only to alive mafia members
      for (const [id, ps] of this.playerStates) {
        if (ps.role === "mafia" && ps.isAlive) {
          this._sendTo(id, hostMsg);
        }
      }
    } else {
      this._broadcast(hostMsg);
    }
  }

  private _handleSendReaction(playerId: string, emoji: string): void {
    const player = this.players.get(playerId);
    if (!player) return;
    // Broadcast reaction as chat in public channel
    this._broadcast({
      type: "chatMessage",
      channel: "reactions",
      senderId: playerId,
      senderName: player.displayName,
      text: emoji,
      timestamp: Date.now(),
    });
  }

  // ─── Phase management ────────────────────────────────────────────────────────

  private _schedulePhaseAdvance(): void {
    if (!this.gameState) return;
    const ms = getDeadlineMs(this.gameState.phase, this.settings);
    if (ms === undefined) return;
    this._clearPhaseTimer();
    this.phaseTimer = setTimeout(() => this._advancePhase(), ms);
  }

  private _clearPhaseTimer(): void {
    if (this.phaseTimer !== null) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
  }

  private _advancePhase(): void {
    if (!this.gameState) return;
    this._clearPhaseTimer();

    const current = this.gameState.phase;

    // Handle phase-end resolution before advancing
    if (current === "publicVoting") {
      this._resolvePublicVoting();
      return; // resolvePublicVoting will call _advancePhase again
    }
    if (current === "mafiaVoting") {
      this._resolveMafiaVoting();
      return;
    }

    let next = getNextPhase(current);

    // Skip ability phase if no ability roles alive
    if (next === "abilityPhase") {
      const counts = getAliveCounts([...this.playerStates.values()]);
      if (shouldSkipAbilityPhase(counts)) {
        next = getNextPhase(next);
      }
    }

    if (next === "endCheck") {
      this._checkWinCondition();
      return;
    }

    this.gameState = { ...this.gameState, phase: next };
    this.votes = this.votes.filter((v) => v.phase !== "publicVoting" && v.phase !== "mafiaVoting");
    this.abilityActions = [];

    this._broadcastGameState();
    this._schedulePhaseAdvance();
  }

  private _resolvePublicVoting(): void {
    if (!this.gameState) return;
    const pvVotes = this.votes.filter((v) => v.phase === "publicVoting");
    const result = resolvePublicVoting(pvVotes, this.gameState.votingSubRound);

    if (result.runoffStarted && result.runoffCandidates) {
      this.gameState = {
        ...this.gameState,
        votingSubRound: this.gameState.votingSubRound + 1,
        tiedCandidates: result.runoffCandidates,
      };
      this.votes = this.votes.filter((v) => v.phase !== "publicVoting");
      this._broadcastGameState();
      this._schedulePhaseAdvance();
      return;
    }

    if (result.eliminated) {
      const ps = this.playerStates.get(result.eliminated);
      if (ps) {
        ps.isAlive = false;
        ps.eliminatedAtRound = this.gameState.round;
      }
    }

    this.gameState = { ...this.gameState, phase: "abilityPhase", votingSubRound: 0, tiedCandidates: [] };

    const counts = getAliveCounts([...this.playerStates.values()]);
    if (shouldSkipAbilityPhase(counts)) {
      this.gameState = { ...this.gameState, phase: "mafiaVoting" };
    }

    if (this._checkWinCondition()) return;

    this.votes = this.votes.filter((v) => v.phase !== "publicVoting");
    this._broadcastGameState();
    this._schedulePhaseAdvance();
  }

  private _resolveMafiaVoting(): void {
    if (!this.gameState) return;
    const mvVotes = this.votes.filter((v) => v.phase === "mafiaVoting");
    const result = resolveMafiaVoting(mvVotes);

    if (result.eliminated) {
      const ps = this.playerStates.get(result.eliminated);
      if (ps) {
        const hadBoy = ps.role === "boy" && ps.isAlive;
        ps.isAlive = false;
        ps.eliminatedAtRound = this.gameState.round;

        if (hadBoy) {
          // Boy gets revenge — wait for boyRevenge message (or auto-advance after timer)
          this.gameState = { ...this.gameState, phase: "resolution" };
          this._broadcastGameState();
          // Give boy 15s to pick revenge target
          this._clearPhaseTimer();
          this.phaseTimer = setTimeout(() => {
            this.gameState = { ...this.gameState!, phase: "endCheck" };
            this._checkWinCondition();
          }, 15_000);
          return;
        }
      }
    }

    this.gameState = { ...this.gameState, phase: "endCheck" };
    if (this._checkWinCondition()) return;

    this.gameState = { ...this.gameState, phase: "discussion", round: this.gameState.round + 1 };
    this.votes = [];
    this._broadcastGameState();
    this._schedulePhaseAdvance();
  }

  /** Returns true if the game ended. */
  private _checkWinCondition(): boolean {
    if (!this.gameState) return false;
    const winner = getWinnerFaction([...this.playerStates.values()]);
    if (winner) {
      this.gameState = { ...this.gameState, phase: "finished", winner };
      this._clearPhaseTimer();
      this._broadcastGameState();
      return true;
    }
    return false;
  }

  // ─── Ability helpers ─────────────────────────────────────────────────────────

  private _upsertAbilityAction(action: AbilityActionState): void {
    const idx = this.abilityActions.findIndex((a) => a.actorId === action.actorId);
    if (idx >= 0) {
      this.abilityActions[idx] = action;
    } else {
      this.abilityActions.push(action);
    }
  }

  private _allAbilityActorsConfirmed(): boolean {
    const alive = [...this.playerStates.values()].filter((p) => p.isAlive);
    const abilityActors = alive.filter((p) => p.role === "sheikh" || p.role === "girl");
    return abilityActors.every((actor) =>
      this.abilityActions.some((a) => a.actorId === actor.id && a.confirmed),
    );
  }

  // ─── Broadcast helpers ───────────────────────────────────────────────────────

  private _broadcastGameState(): void {
    if (!this.gameState) return;
    this._broadcast({
      type: "gameState",
      state: this.gameState,
      players: [...this.playerStates.values()],
    });
  }

  private _broadcastVotes(): void {
    this._broadcast({ type: "voteUpdate", votes: this.votes });
  }

  private _broadcast(msg: HostMessage): void {
    const data = encodeMessage(msg);
    for (const playerId of this.players.keys()) {
      if (playerId === this.hostPlayerId) continue; // host reads from memory
      this._socketSend(playerId, data);
    }
    // Notify the host's own in-process listener
    this._onHostMessage?.(msg);
  }

  private _broadcastExcept(excludeId: string, msg: HostMessage): void {
    const data = encodeMessage(msg);
    for (const playerId of this.players.keys()) {
      if (playerId === excludeId || playerId === this.hostPlayerId) continue;
      this._socketSend(playerId, data);
    }
    if (excludeId !== this.hostPlayerId) {
      this._onHostMessage?.(msg);
    }
  }

  private _sendTo(playerId: string, msg: HostMessage): void {
    if (playerId === this.hostPlayerId) {
      this._onHostMessage?.(msg);
      return;
    }
    this._socketSend(playerId, encodeMessage(msg));
  }

  /**
   * In-process callback used by LanAdapter (host mode) to receive messages
   * without going through the network.
   */
  _onHostMessage: ((msg: HostMessage) => void) | null = null;

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  private _requirePhase(playerId: string, phase: string): boolean {
    if (this.gameState?.phase !== phase) {
      this._sendTo(playerId, { type: "error", message: `Action not allowed in ${this.gameState?.phase} phase` });
      return false;
    }
    return true;
  }

  private _generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  private _generatePlayerId(): string {
    return `player_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }
}
