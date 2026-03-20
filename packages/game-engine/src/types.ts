export const GAME_PHASES = [
  "lobby",
  "cardDistribution",
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
  "endCheck",
  "finished",
] as const;

export type GamePhase = (typeof GAME_PHASES)[number];

export const PLAYER_ROLES = ["mafia", "citizen", "sheikh", "girl", "boy"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export const FACTIONS = ["mafia", "citizens"] as const;
export type Faction = (typeof FACTIONS)[number];

export const ACTION_ROLES = ["sheikh", "girl", "boy"] as const;
export type ActionRole = (typeof ACTION_ROLES)[number];

export type MemeLevel = "normal" | "fun" | "chaos";

export interface RoomSettings {
  discussionDuration: number;
  maxPlayers: number;
  enableSheikh: boolean;
  enableGirl: boolean;
  enableBoy: boolean;
  memeLevel: MemeLevel;
  isPublic: boolean;
  password?: string;
  customMafiaCount?: number;
  publicVotingDuration?: number | null;
  abilityPhaseDuration?: number | null;
  mafiaVotingDuration?: number | null;
}

export interface PlayerState {
  id: string;
  role: PlayerRole;
  isAlive: boolean;
  eliminatedAtRound?: number;
}

export interface GameState {
  phase: GamePhase;
  round: number;
  votingSubRound: number;
  tiedCandidates: string[];
  winner?: Faction;
}

export interface Vote {
  voterId: string;
  targetId?: string;
  phase: "publicVoting" | "mafiaVoting";
}

export interface AbilityAction {
  role: ActionRole;
  actorId: string;
  targetId: string;
  result?: Faction;
  confirmed: boolean;
}
