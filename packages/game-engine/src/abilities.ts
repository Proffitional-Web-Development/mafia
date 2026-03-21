import type { AbilityAction, Faction, PlayerRole } from "./types.js";

export const BOY_REVENGE_MS = 30_000;

export function toFaction(role: PlayerRole): Faction {
  return role === "mafia" ? "mafia" : "citizens";
}

export function canUseAbility(
  role: PlayerRole,
  actorId: string,
  targetId: string,
  actorAlive: boolean,
  targetAlive: boolean,
):
  | { allowed: true }
  | { allowed: false; reason: string } {
  if (!actorAlive) {
    return { allowed: false, reason: "Actor is not alive." };
  }
  if (!targetAlive) {
    return { allowed: false, reason: "Target is not alive." };
  }
  if (role === "sheikh" && actorId === targetId) {
    return { allowed: false, reason: "Sheikh cannot investigate themselves." };
  }
  if (role !== "sheikh" && role !== "girl" && role !== "boy") {
    return { allowed: false, reason: "Role cannot use abilities." };
  }
  return { allowed: true };
}

export function isAbilityPhaseComplete(
  actions: Pick<AbilityAction, "role" | "confirmed">[],
  hasAliveSheikh: boolean,
  hasAliveGirl: boolean,
): boolean {
  const sheikhAction = actions.find((a) => a.role === "sheikh");
  const girlAction = actions.find((a) => a.role === "girl");

  const sheikhDone = !hasAliveSheikh || Boolean(sheikhAction?.confirmed);
  const girlDone = !hasAliveGirl || Boolean(girlAction?.confirmed);

  return sheikhDone && girlDone;
}

export function checkGirlProtection(
  targetId: string,
  girlAction?: { targetId: string },
): boolean {
  if (!girlAction) return false;
  return girlAction.targetId === targetId;
}

export function isBoyRevengeEligible(
  boy: { isAlive: boolean; eliminatedAtRound?: number },
  currentRound: number,
): boolean {
  return !boy.isAlive && boy.eliminatedAtRound === currentRound;
}
