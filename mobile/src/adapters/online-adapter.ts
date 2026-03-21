// OnlineAdapter — implements GameAdapter for Convex-backed online play.
//
// NOTE ON CONVEX HOOKS:
// Convex mutations (useMutation) and queries (useQuery) are React hooks and
// can only be called inside components. This adapter stores the roomId/gameId
// as instance state so that screens can read it and call Convex hooks directly,
// using the api references documented in each method's TODO comment.
//
// Pattern used by screens:
//   const adapter = useAdapter() as OnlineAdapter;
//   const castVote = useMutation(api.publicVoting.castPublicVote);
//   onPress={() => castVote({ gameId: adapter.gameId!, targetPlayerId })
//
// The subscription methods (subscribeGameState etc.) are no-ops in the online
// adapter — screens use useQuery from convex/react directly, which provides
// real-time updates via the Convex websocket.

import type { GameAdapter, GameState, ModeConfig, RoomSettings, PlayerInfo, ChatMessage, VoteInfo, RoomInfo } from "./types";
import { GameError } from "./types";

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

  // TODO: Populate this from Convex auth (viewer query) after connecting.
  private _myPlayerId: string | null = null;

  getMyPlayerId(): string | null {
    return this._myPlayerId;
  }

  // ── Connection ────────────────────────────────────────────────────────────

  async connect(config: ModeConfig): Promise<void> {
    if (config.mode !== "online") {
      throw new GameError("WRONG_MODE", "OnlineAdapter only supports online mode.");
    }
    // TODO: Store config. The ConvexReactClient is initialized in src/lib/convex.ts
    // and the auth token is managed by convex-auth (ConvexAuthProvider).
    // This method is a no-op for online mode beyond bookkeeping.
    this._config = config;
  }

  async disconnect(): Promise<void> {
    // TODO: Sign out via convexAuth signOut() if needed.
    this.roomId = null;
    this.gameId = null;
    this._config = null;
  }

  onConnectionLost(handler: () => void): void {
    // TODO: Wire to Convex client connection status events when SDK exposes them.
    this._connectionLostHandler = handler;
  }

  async reconnect(): Promise<void> {
    // TODO: Convex client reconnects automatically; this could reset local state
    // or trigger a re-auth flow if the token expired.
  }

  // ── Room ──────────────────────────────────────────────────────────────────

  async createRoom(settings: Partial<RoomSettings>): Promise<string> {
    // TODO: Call useMutation(api.rooms.createRoom) from the calling screen.
    // Args: { settings: { mafiaCount, publicVotingDuration, ... } }
    // Returns: { roomId, code } — store this.roomId and return code.
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.createRoom from the screen component.");
  }

  async joinRoom(code: string, password?: string): Promise<void> {
    // TODO: Call useMutation(api.rooms.joinRoom) from the calling screen.
    // Args: { code, password? }
    // On success store: this.roomId = result.roomId
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.joinRoom from the screen component.");
  }

  async leaveRoom(): Promise<void> {
    // TODO: Call useMutation(api.rooms.leaveRoom) from the calling screen.
    // Args: { roomId: this.roomId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.leaveRoom from the screen component.");
  }

  async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    // TODO: Call useMutation(api.rooms.updateRoomSettings) from the calling screen.
    // Args: { roomId: this.roomId, settings }
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.updateRoomSettings from the screen component.");
  }

  async kickPlayer(playerId: string): Promise<void> {
    // TODO: Call useMutation(api.rooms.kickPlayer) from the calling screen.
    // Args: { roomId: this.roomId, targetUserId: playerId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.kickPlayer from the screen component.");
  }

  // ── Game flow ─────────────────────────────────────────────────────────────

  async startGame(): Promise<void> {
    // TODO: Call useMutation(api.rooms.startGame) from the calling screen.
    // Args: { roomId: this.roomId }
    // On success store: this.gameId = result.gameId
    throw new GameError("NOT_IMPLEMENTED", "Call api.rooms.startGame from the screen component.");
  }

  async skipPhase(): Promise<void> {
    // TODO: Call useMutation(api.stateMachine.skipPhase) from the calling screen.
    // Args: { gameId: this.gameId }
    // Coordinator-only action.
    throw new GameError("NOT_IMPLEMENTED", "Call api.stateMachine.skipPhase from the screen component.");
  }

  // ── Public voting ─────────────────────────────────────────────────────────

  async castPublicVote(targetPlayerId: string): Promise<void> {
    // TODO: Call useMutation(api.publicVoting.castPublicVote) from the calling screen.
    // Args: { gameId: this.gameId, targetPlayerId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.publicVoting.castPublicVote from the screen component.");
  }

  async skipPublicVote(): Promise<void> {
    // TODO: Call useMutation(api.publicVoting.castPublicVote) from the calling screen.
    // Args: { gameId: this.gameId, isSkip: true }
    throw new GameError("NOT_IMPLEMENTED", "Call api.publicVoting.castPublicVote (isSkip: true) from the screen component.");
  }

  async confirmPublicVoting(): Promise<void> {
    // TODO: Call useMutation(api.publicVoting.confirmVoting) from the calling screen.
    // Args: { gameId: this.gameId }
    // Room owner / coordinator only.
    throw new GameError("NOT_IMPLEMENTED", "Call api.publicVoting.confirmVoting from the screen component.");
  }

  // ── Mafia voting ──────────────────────────────────────────────────────────

  async castMafiaVote(targetPlayerId: string): Promise<void> {
    // TODO: Call useMutation(api.mafiaVoting.castMafiaVote) from the calling screen.
    // Args: { gameId: this.gameId, targetPlayerId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.mafiaVoting.castMafiaVote from the screen component.");
  }

  async confirmMafiaVoting(): Promise<void> {
    // TODO: Call useMutation(api.mafiaVoting.confirmMafiaVoting) from the calling screen.
    // Args: { gameId: this.gameId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.mafiaVoting.confirmMafiaVoting from the screen component.");
  }

  // ── Abilities ─────────────────────────────────────────────────────────────

  async useSheikhAbility(targetPlayerId: string): Promise<void> {
    // TODO: Call useMutation(api.abilityPhase.useSheikhAbility) from the calling screen.
    // Args: { gameId: this.gameId, targetPlayerId }
    // Returns: { success, faction } — faction reveals if target is "mafia" | "citizens".
    throw new GameError("NOT_IMPLEMENTED", "Call api.abilityPhase.useSheikhAbility from the screen component.");
  }

  async useGirlAbility(targetPlayerId: string): Promise<void> {
    // TODO: Call useMutation(api.abilityPhase.useGirlAbility) from the calling screen.
    // Args: { gameId: this.gameId, targetPlayerId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.abilityPhase.useGirlAbility from the screen component.");
  }

  async confirmAbilityAction(): Promise<void> {
    // TODO: Call useMutation(api.abilityPhase.confirmAbilityAction) from the calling screen.
    // Args: { gameId: this.gameId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.abilityPhase.confirmAbilityAction from the screen component.");
  }

  // ── Boy revenge ───────────────────────────────────────────────────────────

  async useBoyRevenge(targetPlayerId: string): Promise<void> {
    // TODO: Call useMutation(api.resolution.useBoyRevenge) from the calling screen.
    // Args: { gameId: this.gameId, targetPlayerId }
    throw new GameError("NOT_IMPLEMENTED", "Call api.resolution.useBoyRevenge from the screen component.");
  }

  // ── Chat ──────────────────────────────────────────────────────────────────

  async sendChat(
    channel: "public" | "mafia",
    text: string,
    anonymous?: boolean,
  ): Promise<void> {
    // TODO: Call useMutation(api.chat.sendChatMessage) from the calling screen.
    // Args: { gameId: this.gameId, channel, content: text, anonymous }
    throw new GameError("NOT_IMPLEMENTED", "Call api.chat.sendChatMessage from the screen component.");
  }

  async sendReaction(emoji: string): Promise<void> {
    // TODO: Call useMutation(api.reactions.setEmojiReaction) from the calling screen.
    // Args: { gameId: this.gameId, emoji }
    // Reactions are only active during publicVoting phase.
    throw new GameError("NOT_IMPLEMENTED", "Call api.reactions.setEmojiReaction from the screen component.");
  }

  // ── Subscriptions ─────────────────────────────────────────────────────────
  // Online mode uses Convex's real-time useQuery hooks directly in screens.
  // These stub subscriptions exist to satisfy the GameAdapter interface for
  // LAN / Local adapters that use callback-based push.

  subscribeGameState(_cb: (state: GameState) => void): () => void {
    // TODO (online mode): Use useQuery(api.stateMachine.getGameState, { gameId }) in the screen.
    return () => {};
  }

  subscribeChat(_cb: (messages: ChatMessage[]) => void): () => void {
    // TODO (online mode): Use useQuery(api.chat.getChatMessages, { gameId, channel }) in the screen.
    return () => {};
  }

  subscribePlayers(_cb: (players: PlayerInfo[]) => void): () => void {
    // TODO (online mode): Use useQuery(api.players.getPlayers, { gameId }) in the screen.
    return () => {};
  }

  subscribeVotes(_cb: (votes: VoteInfo[]) => void): () => void {
    // TODO (online mode): Use useQuery(api.publicVoting.getPublicVotes, { gameId }) in the screen.
    return () => {};
  }

  subscribeRoom(_cb: (room: RoomInfo) => void): () => void {
    // TODO (online mode): Use useQuery(api.rooms.getRoomState, { roomId }) in the screen.
    return () => {};
  }
}
