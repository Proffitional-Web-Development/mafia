// GameAdapter interface — shared abstraction for Online (Convex), LAN, and Local modes.
// All game screens depend on this interface, not on Convex directly.

import type {
  GamePhase,
  GameState,
  RoomSettings,
  PlayerRole,
  PlayerState,
  Vote,
  AbilityAction,
  Faction,
} from "@mafia/engine";

export type {
  GamePhase,
  GameState,
  RoomSettings,
  PlayerRole,
  PlayerState,
  Vote,
  AbilityAction,
  Faction,
};

export type ModeConfig =
  | { mode: "online"; convexUrl: string; authToken: string }
  | { mode: "lan"; host?: boolean; hostAddress?: string; displayName: string }
  | { mode: "local"; playerNames: string[] };

export class GameError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "GameError";
  }
}

export interface GameAdapter {
  // ── Connection ────────────────────────────────────────────────────────────
  connect(config: ModeConfig): Promise<void>;
  disconnect(): Promise<void>;
  onConnectionLost(handler: () => void): void;
  reconnect(): Promise<void>;

  // ── Room ──────────────────────────────────────────────────────────────────
  // Convex: api.rooms.createRoom / joinRoom / leaveRoom / updateRoomSettings / kickPlayer
  createRoom(settings: Partial<RoomSettings>): Promise<string>; // returns room code
  joinRoom(code: string, password?: string): Promise<void>;
  leaveRoom(): Promise<void>;
  updateSettings(settings: Partial<RoomSettings>): Promise<void>;
  kickPlayer(playerId: string): Promise<void>;

  // ── Game flow ─────────────────────────────────────────────────────────────
  // Convex: api.rooms.startGame / stateMachine.skipPhase (coordinator only)
  startGame(): Promise<void>;
  skipPhase(): Promise<void>;

  // ── Public voting ─────────────────────────────────────────────────────────
  // Convex: api.publicVoting.castPublicVote / confirmVoting
  castPublicVote(targetPlayerId: string): Promise<void>;
  skipPublicVote(): Promise<void>;
  confirmPublicVoting(): Promise<void>;

  // ── Mafia voting ──────────────────────────────────────────────────────────
  // Convex: api.mafiaVoting.castMafiaVote / confirmMafiaVoting
  castMafiaVote(targetPlayerId: string): Promise<void>;
  confirmMafiaVoting(): Promise<void>;

  // ── Abilities ─────────────────────────────────────────────────────────────
  // Convex: api.abilityPhase.useSheikhAbility / useGirlAbility / confirmAbilityAction
  useSheikhAbility(targetPlayerId: string): Promise<void>;
  useGirlAbility(targetPlayerId: string): Promise<void>;
  confirmAbilityAction(): Promise<void>;

  // ── Boy revenge ───────────────────────────────────────────────────────────
  // Convex: api.resolution.useBoyRevenge
  useBoyRevenge(targetPlayerId: string): Promise<void>;

  // ── Chat ──────────────────────────────────────────────────────────────────
  // Convex: api.chat.sendChatMessage / api.reactions.setEmojiReaction
  sendChat(
    channel: "public" | "mafia",
    text: string,
    anonymous?: boolean,
  ): Promise<void>;
  sendReaction(emoji: string): Promise<void>;

  // ── Subscriptions ─────────────────────────────────────────────────────────
  // Online mode: these delegate to Convex useQuery hooks (called from screens).
  // The adapter exposes them as callback-based subscriptions so other modes
  // (LAN, Local) can plug in WebSocket or in-memory state.
  subscribeGameState(cb: (state: GameState) => void): () => void;
  subscribeChat(cb: (messages: any[]) => void): () => void;
  subscribePlayers(cb: (players: any[]) => void): () => void;
  subscribeVotes(cb: (votes: any[]) => void): () => void;
  subscribeRoom(cb: (room: any) => void): () => void;

  // ── Capabilities ─────────────────────────────────────────────────────────
  capabilities: {
    voice: boolean;
    push: boolean;
    chat: boolean;
    reactions: boolean;
  };
}
