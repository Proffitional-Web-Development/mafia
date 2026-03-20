import type { GameState, PlayerState, PlayerRole, RoomSettings, Vote, Faction } from "./types.js";

// Client → Host
export type ClientMessage =
  | { type: "join"; displayName: string }
  | { type: "leave" }
  | { type: "startGame" }
  | { type: "skipPhase" }
  | { type: "castPublicVote"; targetId: string }
  | { type: "skipPublicVote" }
  | { type: "confirmPublicVoting" }
  | { type: "castMafiaVote"; targetId: string }
  | { type: "confirmMafiaVoting" }
  | { type: "useSheikhAbility"; targetId: string }
  | { type: "useGirlAbility"; targetId: string }
  | { type: "confirmAbilityAction" }
  | { type: "boyRevenge"; targetId: string }
  | { type: "kickPlayer"; playerId: string }
  | { type: "updateSettings"; settings: Partial<RoomSettings> }
  | { type: "sendChat"; channel: "public" | "mafia"; text: string; anonymous?: boolean }
  | { type: "sendReaction"; emoji: string };

// Host → Client
export type HostMessage =
  | { type: "roomInfo"; roomCode: string; settings: RoomSettings; players: Array<{ id: string; name: string }> }
  | { type: "gameState"; state: GameState; players: PlayerState[] }
  | { type: "yourRole"; role: PlayerRole; mafiaTeammates?: string[] }
  | { type: "playerJoined"; playerId: string; displayName: string }
  | { type: "playerLeft"; playerId: string }
  | { type: "voteUpdate"; votes: Vote[] }
  | { type: "abilityResult"; role: string; result?: Faction }
  | { type: "chatMessage"; channel: string; senderId: string; senderName: string; text: string; timestamp: number }
  | { type: "error"; message: string }
  | { type: "kicked" };

export function encodeMessage(msg: ClientMessage | HostMessage): string {
  return JSON.stringify(msg);
}

export function decodeClientMessage(data: string): ClientMessage {
  return JSON.parse(data) as ClientMessage;
}

export function decodeHostMessage(data: string): HostMessage {
  return JSON.parse(data) as HostMessage;
}
