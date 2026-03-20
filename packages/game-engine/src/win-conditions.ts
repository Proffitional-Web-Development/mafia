import type { Faction, PlayerState } from "./types.js";

export interface AliveCounts {
  alivePlayers: PlayerState[];
  aliveMafia: number;
  aliveCitizens: number;
  hasAliveSheikh: boolean;
  hasAliveGirl: boolean;
  hasAliveBoy: boolean;
}

export function getAliveCounts(players: PlayerState[]): AliveCounts {
  const alivePlayers = players.filter((p) => p.isAlive);
  const aliveMafia = alivePlayers.filter((p) => p.role === "mafia").length;
  const aliveCitizens = alivePlayers.length - aliveMafia;
  const hasAliveSheikh = alivePlayers.some((p) => p.role === "sheikh");
  const hasAliveGirl = alivePlayers.some((p) => p.role === "girl");
  const hasAliveBoy = alivePlayers.some((p) => p.role === "boy");

  return {
    alivePlayers,
    aliveMafia,
    aliveCitizens,
    hasAliveSheikh,
    hasAliveGirl,
    hasAliveBoy,
  };
}

export function getWinnerFaction(players: PlayerState[]): Faction | null {
  const { aliveMafia, aliveCitizens } = getAliveCounts(players);
  if (aliveMafia === 0) return "citizens";
  if (aliveMafia >= aliveCitizens) return "mafia";
  return null;
}
