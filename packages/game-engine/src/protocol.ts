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

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const CLIENT_MESSAGE_TYPES = new Set<string>([
  "join", "leave", "startGame", "skipPhase",
  "castPublicVote", "skipPublicVote", "confirmPublicVoting",
  "castMafiaVote", "confirmMafiaVoting",
  "useSheikhAbility", "useGirlAbility", "confirmAbilityAction",
  "boyRevenge", "kickPlayer", "updateSettings", "sendChat", "sendReaction",
]);

const HOST_MESSAGE_TYPES = new Set<string>([
  "roomInfo", "gameState", "yourRole",
  "playerJoined", "playerLeft",
  "voteUpdate", "abilityResult", "chatMessage",
  "error", "kicked",
]);

/** Required fields per ClientMessage type (only types that have required fields). */
const CLIENT_REQUIRED_FIELDS: Record<string, string[]> = {
  join: ["displayName"],
  castPublicVote: ["targetId"],
  castMafiaVote: ["targetId"],
  useSheikhAbility: ["targetId"],
  useGirlAbility: ["targetId"],
  boyRevenge: ["targetId"],
  kickPlayer: ["playerId"],
  updateSettings: ["settings"],
  sendChat: ["channel", "text"],
  sendReaction: ["emoji"],
};

/** Required fields per HostMessage type (only types that have required fields). */
const HOST_REQUIRED_FIELDS: Record<string, string[]> = {
  roomInfo: ["roomCode", "settings", "players"],
  gameState: ["state", "players"],
  yourRole: ["role"],
  playerJoined: ["playerId", "displayName"],
  playerLeft: ["playerId"],
  voteUpdate: ["votes"],
  abilityResult: ["role"],
  chatMessage: ["channel", "senderId", "senderName", "text", "timestamp"],
  error: ["message"],
};

function validateType(parsed: unknown, validTypes: Set<string>): string {
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Message must be a JSON object");
  }
  const obj = parsed as Record<string, unknown>;
  if (typeof obj["type"] !== "string") {
    throw new Error("Missing required field: type (must be a string)");
  }
  const t = obj["type"];
  if (!validTypes.has(t)) {
    throw new Error(`Unknown message type: "${t}"`);
  }
  return t;
}

function validateRequiredFields(
  obj: Record<string, unknown>,
  requiredFieldsMap: Record<string, string[]>
): void {
  const t = obj["type"] as string;
  const required = requiredFieldsMap[t];
  if (!required) return;
  for (const field of required) {
    if (!(field in obj) || obj[field] === undefined) {
      throw new Error(`Message type "${t}" is missing required field: ${field}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function encodeMessage(msg: ClientMessage | HostMessage): string {
  return JSON.stringify(msg);
}

export function decodeClientMessage(data: string): ClientMessage {
  const parsed: unknown = JSON.parse(data); // throws on bad JSON
  const type = validateType(parsed, CLIENT_MESSAGE_TYPES);
  const obj = parsed as Record<string, unknown>;
  validateRequiredFields(obj, CLIENT_REQUIRED_FIELDS);
  void type;
  return obj as unknown as ClientMessage;
}

export function decodeHostMessage(data: string): HostMessage {
  const parsed: unknown = JSON.parse(data); // throws on bad JSON
  const type = validateType(parsed, HOST_MESSAGE_TYPES);
  const obj = parsed as Record<string, unknown>;
  validateRequiredFields(obj, HOST_REQUIRED_FIELDS);
  void type;
  return obj as unknown as HostMessage;
}
