// OnlineAdapter — implements GameAdapter for Convex-backed online play.
//
// Uses ConvexReactClient directly (imperative API) so the adapter can be
// instantiated outside of React components.  This means:
//  - client.mutation()  — for all write operations
//  - client.watchQuery() / watch.onUpdate() — for subscriptions
//
// Convex IDs are typed in the backend but arrive as plain strings from
// navigation params, so we cast to `any` where the API expects a typed Id.

import { makeFunctionReference } from "convex/server";
import type { ConvexReactClient } from "convex/react";
import type { GameAdapter, GameState, ModeConfig, RoomSettings, PlayerInfo, ChatMessage, VoteInfo, RoomInfo } from "./types";
import { GameError } from "./types";

// ---------------------------------------------------------------------------
// Function references — replace with api.* imports once `convex generate` runs
// ---------------------------------------------------------------------------

const r = <T extends "mutation" | "query" | "action">(name: string) =>
  makeFunctionReference<T>(name);

const roomsCreateRoom       = r<"mutation">("rooms:createRoom");
const roomsJoinRoom         = r<"mutation">("rooms:joinRoom");
const roomsLeaveRoom        = r<"mutation">("rooms:leaveRoom");
const roomsUpdateSettings   = r<"mutation">("rooms:updateRoomSettings");
const roomsKickPlayer       = r<"mutation">("rooms:kickPlayer");
const roomsStartGame        = r<"mutation">("rooms:startGame");
const stateMachineSkipPhase = r<"mutation">("stateMachine:skipPhase");
const castPublicVoteFn      = r<"mutation">("publicVoting:castPublicVote");
const confirmPublicVotingFn = r<"mutation">("publicVoting:confirmVoting");
const castMafiaVoteFn       = r<"mutation">("mafiaVoting:castMafiaVote");
const confirmMafiaVotingFn  = r<"mutation">("mafiaVoting:confirmMafiaVoting");
const useSheikhAbilityFn    = r<"mutation">("abilityPhase:useSheikhAbility");
const useGirlAbilityFn      = r<"mutation">("abilityPhase:useGirlAbility");
const confirmAbilityFn      = r<"mutation">("abilityPhase:confirmAbilityAction");
const useBoyRevengeFn       = r<"mutation">("resolution:useBoyRevenge");
const sendChatMessageFn     = r<"mutation">("chat:sendChatMessage");
const setEmojiReactionFn    = r<"mutation">("reactions:setEmojiReaction");

const getGameStateFn    = r<"query">("stateMachine:getGameState");
const getChatMessagesFn = r<"query">("chat:getChatMessages");
const getPlayersFn      = r<"query">("players:getPlayers");
const getPublicVotesFn  = r<"query">("publicVoting:getPublicVotes");
const getRoomStateFn    = r<"query">("rooms:getRoomState");
const getCurrentUserFn  = r<"query">("users:getCurrentUser");

// ---------------------------------------------------------------------------

export class OnlineAdapter implements GameAdapter {
  // Active context — populated after createRoom / joinRoom
  roomId: string | null = null;
  gameId: string | null = null;

  private _connectionLostHandler: (() => void) | null = null;
  private _config: Extract<ModeConfig, { mode: "online" }> | null = null;

  readonly capabilities = {
    voice: true,
    push: true,
    chat: true,
    reactions: true,
  } as const;

  private _myPlayerId: string | null = null;

  constructor(private readonly client: ConvexReactClient) {}

  getMyPlayerId(): string | null {
    return this._myPlayerId;
  }

  // ── Connection ────────────────────────────────────────────────────────────

  async connect(config: ModeConfig): Promise<void> {
    if (config.mode !== "online") {
      throw new GameError("WRONG_MODE", "OnlineAdapter only supports online mode.");
    }
    this._config = config;
  }

  async disconnect(): Promise<void> {
    this.roomId = null;
    this.gameId = null;
    this._config = null;
    this._myPlayerId = null;
  }

  onConnectionLost(handler: () => void): void {
    // Convex client reconnects automatically; we store the handler for future use.
    this._connectionLostHandler = handler;
  }

  async reconnect(): Promise<void> {
    // Convex reconnects automatically; nothing to do here.
  }

  // ── Room ──────────────────────────────────────────────────────────────────

  async createRoom(settings: Partial<RoomSettings>): Promise<string> {
    const result = await this.client.mutation(roomsCreateRoom as any, { settings } as any);
    this.roomId = result.roomId;
    return result.code;
  }

  async joinRoom(code: string, password?: string): Promise<void> {
    const result = await this.client.mutation(roomsJoinRoom as any, { code, password } as any);
    this.roomId = result.roomId;
  }

  async leaveRoom(): Promise<void> {
    if (!this.roomId) return;
    await this.client.mutation(roomsLeaveRoom as any, { roomId: this.roomId } as any);
    this.roomId = null;
  }

  async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    if (!this.roomId) throw new GameError("NO_ROOM", "Not in a room.");
    await this.client.mutation(roomsUpdateSettings as any, { roomId: this.roomId, settings } as any);
  }

  async kickPlayer(playerId: string): Promise<void> {
    if (!this.roomId) throw new GameError("NO_ROOM", "Not in a room.");
    await this.client.mutation(roomsKickPlayer as any, { roomId: this.roomId, targetUserId: playerId } as any);
  }

  // ── Game flow ─────────────────────────────────────────────────────────────

  async startGame(): Promise<void> {
    if (!this.roomId) throw new GameError("NO_ROOM", "Not in a room.");
    const result = await this.client.mutation(roomsStartGame as any, { roomId: this.roomId } as any);
    this.gameId = result.gameId;
  }

  async skipPhase(): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(stateMachineSkipPhase as any, { gameId: this.gameId } as any);
  }

  // ── Public voting ─────────────────────────────────────────────────────────

  async castPublicVote(targetPlayerId: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(castPublicVoteFn as any, { gameId: this.gameId, targetPlayerId } as any);
  }

  async skipPublicVote(): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(castPublicVoteFn as any, { gameId: this.gameId, isSkip: true } as any);
  }

  async confirmPublicVoting(): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(confirmPublicVotingFn as any, { gameId: this.gameId } as any);
  }

  // ── Mafia voting ──────────────────────────────────────────────────────────

  async castMafiaVote(targetPlayerId: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(castMafiaVoteFn as any, { gameId: this.gameId, targetPlayerId } as any);
  }

  async confirmMafiaVoting(): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(confirmMafiaVotingFn as any, { gameId: this.gameId } as any);
  }

  // ── Abilities ─────────────────────────────────────────────────────────────

  async useSheikhAbility(targetPlayerId: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(useSheikhAbilityFn as any, { gameId: this.gameId, targetPlayerId } as any);
  }

  async useGirlAbility(targetPlayerId: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(useGirlAbilityFn as any, { gameId: this.gameId, targetPlayerId } as any);
  }

  async confirmAbilityAction(): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(confirmAbilityFn as any, { gameId: this.gameId } as any);
  }

  // ── Boy revenge ───────────────────────────────────────────────────────────

  async useBoyRevenge(targetPlayerId: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(useBoyRevengeFn as any, { gameId: this.gameId, targetPlayerId } as any);
  }

  // ── Chat ──────────────────────────────────────────────────────────────────

  async sendChat(
    channel: "public" | "mafia",
    text: string,
    anonymous?: boolean,
  ): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(sendChatMessageFn as any, {
      gameId: this.gameId,
      channel,
      content: text,
      anonymous,
    } as any);
  }

  async sendReaction(emoji: string): Promise<void> {
    if (!this.gameId) throw new GameError("NO_GAME", "Game not started.");
    await this.client.mutation(setEmojiReactionFn as any, { gameId: this.gameId, emoji } as any);
  }

  // ── Subscriptions ─────────────────────────────────────────────────────────
  // Convex watchQuery provides real-time updates via the websocket.
  // Each subscribe* method follows the same pattern:
  //   1. Create a watch via client.watchQuery()
  //   2. Register a callback with watch.onUpdate()  — returns an unsubscribe fn
  //   3. Fire the callback immediately if data is already cached

  subscribeGameState(cb: (state: GameState) => void): () => void {
    if (!this.gameId) return () => {};
    const watch = (this.client as any).watchQuery(getGameStateFn, { gameId: this.gameId });
    const unsubscribe = watch.onUpdate(() => {
      const result = watch.localQueryResult();
      if (result?.me?.userId && !this._myPlayerId) {
        this._myPlayerId = result.me.userId as string;
      }
      if (result?.game) {
        cb(result.game as GameState);
      }
    });
    // Fire immediately if data is already cached
    const cached = watch.localQueryResult();
    if (cached?.me?.userId && !this._myPlayerId) {
      this._myPlayerId = cached.me.userId as string;
    }
    if (cached?.game) cb(cached.game as GameState);
    return unsubscribe;
  }

  subscribeChat(cb: (messages: ChatMessage[]) => void): () => void {
    if (!this.gameId) return () => {};
    const watch = (this.client as any).watchQuery(getChatMessagesFn, { gameId: this.gameId, channel: "public" });
    const unsubscribe = watch.onUpdate(() => {
      const result = watch.localQueryResult();
      if (Array.isArray(result)) cb(result as ChatMessage[]);
    });
    const cached = watch.localQueryResult();
    if (Array.isArray(cached)) cb(cached as ChatMessage[]);
    return unsubscribe;
  }

  subscribePlayers(cb: (players: PlayerInfo[]) => void): () => void {
    if (!this.gameId) return () => {};
    const watch = (this.client as any).watchQuery(getPlayersFn, { gameId: this.gameId });
    const unsubscribe = watch.onUpdate(() => {
      const result = watch.localQueryResult();
      if (Array.isArray(result)) cb(result as PlayerInfo[]);
    });
    const cached = watch.localQueryResult();
    if (Array.isArray(cached)) cb(cached as PlayerInfo[]);
    return unsubscribe;
  }

  subscribeVotes(cb: (votes: VoteInfo[]) => void): () => void {
    if (!this.gameId) return () => {};
    const watch = (this.client as any).watchQuery(getPublicVotesFn, { gameId: this.gameId });
    const unsubscribe = watch.onUpdate(() => {
      const result = watch.localQueryResult();
      const votes = result?.votes ?? result;
      if (Array.isArray(votes)) cb(votes as VoteInfo[]);
    });
    const cached = watch.localQueryResult();
    const cachedVotes = cached?.votes ?? cached;
    if (Array.isArray(cachedVotes)) cb(cachedVotes as VoteInfo[]);
    return unsubscribe;
  }

  subscribeRoom(cb: (room: RoomInfo) => void): () => void {
    if (!this.roomId) return () => {};

    // Subscribe to current user so we can populate _myPlayerId for owner detection
    const userWatch = (this.client as any).watchQuery(getCurrentUserFn, {});
    const unsubUser = userWatch.onUpdate(() => {
      const user = userWatch.localQueryResult();
      if (user?.id && !this._myPlayerId) {
        this._myPlayerId = user.id as string;
      }
    });
    const cachedUser = userWatch.localQueryResult();
    if (cachedUser?.id && !this._myPlayerId) {
      this._myPlayerId = cachedUser.id as string;
    }

    const watch = (this.client as any).watchQuery(getRoomStateFn, { roomId: this.roomId });
    const unsubscribe = watch.onUpdate(() => {
      const result = watch.localQueryResult();
      if (result) cb(result as RoomInfo);
    });
    const cached = watch.localQueryResult();
    if (cached) cb(cached as RoomInfo);
    return () => {
      unsubscribe();
      unsubUser();
    };
  }
}
