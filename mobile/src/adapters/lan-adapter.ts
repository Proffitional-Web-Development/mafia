/**
 * LanAdapter — client-side GameAdapter implementation for LAN mode.
 *
 * When `config.host === true`, the device is the host. The adapter creates a
 * LanHost instance and communicates with it in-process (zero network overhead
 * for the host's own actions).
 *
 * When `config.host !== true`, the adapter connects via TCP to the host
 * device using newline-delimited JSON (hostAddress must be provided as
 * "192.168.x.x" or "192.168.x.x:PORT").
 */

import TcpSocket from "react-native-tcp-socket";
// eslint-disable-next-line @typescript-eslint/no-require-imports
type TcpSocketInstance = ReturnType<typeof TcpSocket.createConnection>;
import type { GameAdapter, ModeConfig, PlayerInfo, ChatMessage, VoteInfo, RoomInfo } from "./types";
import { GameError } from "./types";
import type {
  GameState,
  PlayerState,
  RoomSettings,
  Vote,
} from "./types";
import {
  encodeMessage,
  decodeHostMessage,
  type ClientMessage,
  type HostMessage,
} from "@mafia/engine";
import { LanHost } from "./lan/LanHost";

const DEFAULT_PORT = 7890;
const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 10000];
const HOST_TIMEOUT_MS = 60_000;

type Unsubscribe = () => void;

export class LanAdapter implements GameAdapter {
  readonly capabilities = {
    voice: false,
    push: false,
    chat: true,
    reactions: true,
  };

  getMyPlayerId(): string | null {
    return this.myPlayerId;
  }

  // ─── State ─────────────────────────────────────────────────────────────────

  private host: LanHost | null = null;
  private socket: TcpSocketInstance | null = null;
  private _recvBuffer = "";
  private config: Extract<ModeConfig, { mode: "lan" }> | null = null;
  private myPlayerId: string | null = null;
  private roomCode: string | null = null;
  private isConnected = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private hostTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

  // Cached state for subscriptions
  private _gameState: GameState | null = null;
  private _players: PlayerState[] = [];
  private _votes: Vote[] = [];
  private _room: { roomCode: string; settings: RoomSettings; players: Array<{ id: string; name: string }> } | null = null;
  private _chat: ChatMessage[] = [];

  // Subscription callbacks
  private _gameStateSubs: Array<(s: GameState) => void> = [];
  private _playersSubs: Array<(p: PlayerInfo[]) => void> = [];
  private _votesSubs: Array<(v: VoteInfo[]) => void> = [];
  private _roomSubs: Array<(r: RoomInfo) => void> = [];
  private _chatSubs: Array<(c: ChatMessage[]) => void> = [];
  private _connectionLostHandlers: Array<() => void> = [];

  // ─── GameAdapter: Connection ────────────────────────────────────────────────

  async connect(config: ModeConfig): Promise<void> {
    if (config.mode !== "lan") throw new GameError("WRONG_MODE", "LanAdapter only supports lan mode");
    this.config = config;
    this.myPlayerId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (config.host) {
      await this._connectAsHost(config);
    } else {
      await this._connectAsClient(config);
    }
  }

  async disconnect(): Promise<void> {
    this._clearTimers();
    this._cleanupSocket();
    if (this.host) {
      this.host.stop();
      this.host = null;
    }
    this.isConnected = false;
  }

  onConnectionLost(handler: () => void): void {
    this._connectionLostHandlers.push(handler);
  }

  async reconnect(): Promise<void> {
    if (!this.config) throw new GameError("NOT_CONNECTED", "Not connected");
    await this.disconnect();
    await this.connect(this.config);
  }

  // ─── GameAdapter: Room ──────────────────────────────────────────────────────

  async createRoom(settings: Partial<RoomSettings>): Promise<string> {
    if (!this.config?.host) throw new GameError("NOT_HOST", "Only the host can create a room");
    await this._send({ type: "updateSettings", settings });
    return this.roomCode ?? "";
  }

  async joinRoom(code: string, _password?: string): Promise<void> {
    // In LAN mode the room is joined on connect. code matching is handled by discovery/QR.
    if (this.roomCode && this.roomCode !== code) {
      throw new GameError("WRONG_ROOM", "Connected to a different room");
    }
  }

  async leaveRoom(): Promise<void> {
    await this._send({ type: "leave" });
    await this.disconnect();
  }

  async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    await this._send({ type: "updateSettings", settings });
  }

  async kickPlayer(playerId: string): Promise<void> {
    await this._send({ type: "kickPlayer", playerId });
  }

  // ─── GameAdapter: Game flow ─────────────────────────────────────────────────

  async startGame(): Promise<void> {
    await this._send({ type: "startGame" });
  }

  async skipPhase(): Promise<void> {
    await this._send({ type: "skipPhase" });
  }

  // ─── GameAdapter: Public voting ─────────────────────────────────────────────

  async castPublicVote(targetPlayerId: string): Promise<void> {
    await this._send({ type: "castPublicVote", targetId: targetPlayerId });
  }

  async skipPublicVote(): Promise<void> {
    await this._send({ type: "skipPublicVote" });
  }

  async confirmPublicVoting(): Promise<void> {
    await this._send({ type: "confirmPublicVoting" });
  }

  // ─── GameAdapter: Mafia voting ──────────────────────────────────────────────

  async castMafiaVote(targetPlayerId: string): Promise<void> {
    await this._send({ type: "castMafiaVote", targetId: targetPlayerId });
  }

  async confirmMafiaVoting(): Promise<void> {
    await this._send({ type: "confirmMafiaVoting" });
  }

  // ─── GameAdapter: Abilities ─────────────────────────────────────────────────

  async useSheikhAbility(targetPlayerId: string): Promise<void> {
    await this._send({ type: "useSheikhAbility", targetId: targetPlayerId });
  }

  async useGirlAbility(targetPlayerId: string): Promise<void> {
    await this._send({ type: "useGirlAbility", targetId: targetPlayerId });
  }

  async confirmAbilityAction(): Promise<void> {
    await this._send({ type: "confirmAbilityAction" });
  }

  // ─── GameAdapter: Boy revenge ───────────────────────────────────────────────

  async useBoyRevenge(targetPlayerId: string): Promise<void> {
    await this._send({ type: "boyRevenge", targetId: targetPlayerId });
  }

  // ─── GameAdapter: Chat ──────────────────────────────────────────────────────

  async sendChat(channel: "public" | "mafia", text: string, anonymous?: boolean): Promise<void> {
    await this._send({ type: "sendChat", channel, text, anonymous });
  }

  async sendReaction(emoji: string): Promise<void> {
    await this._send({ type: "sendReaction", emoji });
  }

  // ─── GameAdapter: Subscriptions ─────────────────────────────────────────────

  subscribeGameState(cb: (state: GameState) => void): Unsubscribe {
    this._gameStateSubs.push(cb);
    if (this._gameState) cb(this._gameState);
    return () => { this._gameStateSubs = this._gameStateSubs.filter((s) => s !== cb); };
  }

  subscribeChat(cb: (messages: ChatMessage[]) => void): Unsubscribe {
    this._chatSubs.push(cb);
    if (this._chat.length) cb(this._chat);
    return () => { this._chatSubs = this._chatSubs.filter((s) => s !== cb); };
  }

  subscribePlayers(cb: (players: PlayerInfo[]) => void): Unsubscribe {
    this._playersSubs.push(cb);
    if (this._players.length) cb(this._toPlayerInfos());
    return () => { this._playersSubs = this._playersSubs.filter((s) => s !== cb); };
  }

  subscribeVotes(cb: (votes: VoteInfo[]) => void): Unsubscribe {
    this._votesSubs.push(cb);
    if (this._votes.length) cb(this._toVoteInfos());
    return () => { this._votesSubs = this._votesSubs.filter((s) => s !== cb); };
  }

  subscribeRoom(cb: (room: RoomInfo) => void): Unsubscribe {
    this._roomSubs.push(cb);
    if (this._room) cb(this._toRoomInfo(this._room));
    return () => { this._roomSubs = this._roomSubs.filter((s) => s !== cb); };
  }

  // ─── Private: host setup ────────────────────────────────────────────────────

  private async _connectAsHost(config: Extract<ModeConfig, { mode: "lan" }>): Promise<void> {
    this.host = new LanHost(this.myPlayerId!, config.displayName);

    // Wire in-process message delivery back to this adapter
    this.host._onHostMessage = (msg) => this._handleHostMessage(msg);

    this.roomCode = this.host.getRoomCode();
    this.isConnected = true;

    // Publish initial room info
    this._room = {
      roomCode: this.roomCode,
      settings: this.host.getSettings(),
      players: this.host.getPlayerList(),
    };
    this._notify(this._roomSubs, this._toRoomInfo(this._room));

    // Start the TCP server (networking layer — currently a stub)
    this.host.start(DEFAULT_PORT);
  }

  // ─── Private: client setup ──────────────────────────────────────────────────

  private _connectAsClient(config: Extract<ModeConfig, { mode: "lan" }>): Promise<void> {
    this._cleanupSocket();
    this._recvBuffer = "";
    return new Promise((resolve, reject) => {
      // Parse host and port from hostAddress.
      // Accepts: "192.168.1.5", "192.168.1.5:7890", "ws://192.168.1.5:7890"
      let rawAddress = config.hostAddress ?? `localhost:${DEFAULT_PORT}`;
      // Strip ws:// or wss:// prefix if present
      rawAddress = rawAddress.replace(/^wss?:\/\//, "");
      const colonIdx = rawAddress.lastIndexOf(":");
      let host: string;
      let port: number;
      if (colonIdx !== -1) {
        host = rawAddress.slice(0, colonIdx);
        port = parseInt(rawAddress.slice(colonIdx + 1), 10) || DEFAULT_PORT;
      } else {
        host = rawAddress;
        port = DEFAULT_PORT;
      }

      let settled = false;

      const socket = TcpSocket.createConnection({ host, port }, () => {
        // onConnect callback
        this.isConnected = true;
        this.reconnectAttempt = 0;
        this._resetHostTimeout();
        socket.write(encodeMessage({ type: "join", displayName: config.displayName }) + "\n");
        if (!settled) {
          settled = true;
          resolve();
        }
      });

      this.socket = socket;

      socket.on("data", (data: Buffer | string) => {
        this._resetHostTimeout();
        this._recvBuffer += typeof data === "string" ? data : data.toString("utf8");
        const lines = this._recvBuffer.split("\n");
        // Last element is incomplete (or empty if buffer ended with \n)
        this._recvBuffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const msg = decodeHostMessage(trimmed);
            this._handleHostMessage(msg);
          } catch {
            // ignore malformed
          }
        }
      });

      socket.on("close", () => {
        this.isConnected = false;
        this._scheduleReconnect();
        this._connectionLostHandlers.forEach((h) => h());
      });

      socket.on("error", (err: Error) => {
        if (!settled) {
          settled = true;
          reject(new GameError("TCP_ERROR", `Could not connect to host: ${err.message}`));
        }
      });
    });
  }

  // ─── Private: message routing ────────────────────────────────────────────────

  private _handleHostMessage(msg: HostMessage): void {
    switch (msg.type) {
      case "roomInfo":
        this.roomCode = msg.roomCode;
        this._room = { roomCode: msg.roomCode, settings: msg.settings, players: msg.players };
        this._notify(this._roomSubs, this._toRoomInfo(this._room));
        break;

      case "gameState":
        this._gameState = msg.state;
        this._players = msg.players;
        this._notify(this._gameStateSubs, this._gameState);
        this._notify(this._playersSubs, this._toPlayerInfos());
        break;

      case "yourRole":
        // Store privately; expose via a separate subscription if needed
        break;

      case "playerJoined":
        if (this._room) {
          const alreadyIn = this._room.players.some((p) => p.id === msg.playerId);
          if (!alreadyIn) {
            this._room = {
              ...this._room,
              players: [...this._room.players, { id: msg.playerId, name: msg.displayName }],
            };
            this._notify(this._roomSubs, this._toRoomInfo(this._room));
          }
        }
        break;

      case "playerLeft":
        if (this._room) {
          this._room = {
            ...this._room,
            players: this._room.players.filter((p) => p.id !== msg.playerId),
          };
          this._notify(this._roomSubs, this._toRoomInfo(this._room));
        }
        break;

      case "voteUpdate":
        this._votes = msg.votes;
        this._notify(this._votesSubs, this._toVoteInfos());
        break;

      case "abilityResult":
        // Could add a dedicated subscription if screens need it
        break;

      case "chatMessage": {
        const chatMsg: ChatMessage = {
          id: `${msg.senderId}_${msg.timestamp}`,
          senderId: msg.senderId,
          senderName: msg.senderName,
          content: msg.text,
          channel: msg.channel as "public" | "mafia",
          timestamp: msg.timestamp,
        };
        this._chat = [...this._chat, chatMsg];
        this._notify(this._chatSubs, this._chat);
        break;
      }

      case "error":
        console.warn("[LanAdapter] Host error:", msg.message);
        break;

      case "kicked":
        this.disconnect();
        this._connectionLostHandlers.forEach((h) => h());
        break;
    }
  }

  // ─── Private: send ──────────────────────────────────────────────────────────

  private async _send(msg: ClientMessage): Promise<void> {
    // Host mode — dispatch directly into the in-process LanHost
    if (this.host && this.myPlayerId) {
      this.host._onRawMessage(this.myPlayerId, encodeMessage(msg));
      return;
    }
    // Client mode — send over TCP
    if (this.socket && !this.socket.destroyed) {
      this.socket.write(encodeMessage(msg) + "\n");
      return;
    }
    throw new GameError("NOT_CONNECTED", "Not connected to host");
  }

  // ─── Private: reconnection ──────────────────────────────────────────────────

  private _cleanupSocket(): void {
    if (this.socket) {
      this.socket.destroy();
      this.socket = null;
    }
    this._recvBuffer = "";
  }

  private _scheduleReconnect(): void {
    if (!this.config || this.config.host) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const delay = RECONNECT_DELAYS[Math.min(this.reconnectAttempt, RECONNECT_DELAYS.length - 1)]!;
    this.reconnectAttempt++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connectAsClient(this.config!).catch(() => this._scheduleReconnect());
    }, delay);
  }

  private _resetHostTimeout(): void {
    if (this.hostTimeoutTimer) clearTimeout(this.hostTimeoutTimer);
    this.hostTimeoutTimer = setTimeout(() => {
      this.isConnected = false;
      this._connectionLostHandlers.forEach((h) => h());
    }, HOST_TIMEOUT_MS);
  }

  private _clearTimers(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.hostTimeoutTimer) clearTimeout(this.hostTimeoutTimer);
    this.reconnectTimer = null;
    this.hostTimeoutTimer = null;
  }

  // ─── Private: notify ────────────────────────────────────────────────────────

  private _notify<T>(subs: Array<(v: T) => void>, value: T): void {
    for (const cb of subs) {
      try { cb(value); } catch { /* ignore listener errors */ }
    }
  }

  // ─── Private: mapping helpers ────────────────────────────────────────────────

  private _toPlayerInfos(): PlayerInfo[] {
    return this._players.map((p) => ({
      id: p.id,
      userId: p.id,
      name: this._room?.players.find((rp) => rp.id === p.id)?.name ?? p.id,
      role: p.role,
      isAlive: p.isAlive,
    }));
  }

  private _toVoteInfos(): VoteInfo[] {
    return this._votes.map((v) => ({
      voterId: v.voterId,
      targetId: v.targetId ?? null,
      isSkip: !v.targetId,
    }));
  }

  private _toRoomInfo(room: { roomCode: string; settings: RoomSettings; players: Array<{ id: string; name: string }> }): RoomInfo {
    return {
      id: room.roomCode,
      code: room.roomCode,
      ownerId: room.players[0]?.id ?? "",
      status: this._gameState
        ? this._gameState.phase === "finished" ? "finished" : "playing"
        : "waiting",
      settings: room.settings as unknown as Record<string, unknown>,
    };
  }
}
