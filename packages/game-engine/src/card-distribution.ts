import type { PlayerRole } from "./types.js";
import { getAutoMafiaCount, validateMafiaCount } from "./rules.js";

export interface CardDistributionSettings {
  mafiaCount?: number;
  enabledRoles: {
    sheikh: boolean;
    girl: boolean;
    boy: boolean;
  };
}

const MAX_UINT32_PLUS_ONE = 0x1_0000_0000;

function getSecureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error("Secure random bound must be a positive integer.");
  }

  const threshold =
    Math.floor(MAX_UINT32_PLUS_ONE / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);

  while (true) {
    crypto.getRandomValues(buffer);
    const value = buffer[0];
    if (value < threshold) {
      return value % maxExclusive;
    }
  }
}

export function shuffleArray<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildRoleList(
  playerCount: number,
  settings: CardDistributionSettings,
): PlayerRole[] {
  let mafiaCount = getAutoMafiaCount(playerCount);

  if (settings.mafiaCount !== undefined) {
    const validation = validateMafiaCount(settings.mafiaCount, playerCount);
    if (validation.valid) {
      mafiaCount = settings.mafiaCount;
    }
  }

  const roles: PlayerRole[] = [];

  for (let i = 0; i < mafiaCount; i++) {
    roles.push("mafia");
  }

  let citizenSlots = playerCount - mafiaCount;

  if (settings.enabledRoles.sheikh && citizenSlots > 0) {
    roles.push("sheikh");
    citizenSlots--;
  }
  if (settings.enabledRoles.girl && citizenSlots > 0) {
    roles.push("girl");
    citizenSlots--;
  }
  if (settings.enabledRoles.boy && citizenSlots > 0) {
    roles.push("boy");
    citizenSlots--;
  }

  for (let i = 0; i < citizenSlots; i++) {
    roles.push("citizen");
  }

  return roles;
}
