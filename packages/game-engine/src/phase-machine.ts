import type { GamePhase, RoomSettings } from "./types.js";
import type { AliveCounts } from "./win-conditions.js";

const PHASE_ORDER = [
  "lobby",
  "cardDistribution",
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
  "endCheck",
] as const;

type CorePhase = (typeof PHASE_ORDER)[number];

const PHASE_TO_INDEX: Record<CorePhase, number> = {
  lobby: 0,
  cardDistribution: 1,
  discussion: 2,
  publicVoting: 3,
  abilityPhase: 4,
  mafiaVoting: 5,
  resolution: 6,
  endCheck: 7,
};

export function getNextPhase(current: GamePhase): GamePhase {
  if (current === "finished") return "finished";
  if (current === "endCheck") return "discussion";
  const idx = PHASE_TO_INDEX[current as CorePhase];
  if (idx === undefined) return current;
  return PHASE_ORDER[idx + 1] as GamePhase;
}

export function isTimedPhase(phase: GamePhase): boolean {
  return (
    phase === "discussion" ||
    phase === "publicVoting" ||
    phase === "abilityPhase" ||
    phase === "mafiaVoting"
  );
}

function toMsFromSeconds(seconds: number): number {
  return Math.max(5_000, Math.floor(seconds * 1_000));
}

export function getDeadlineMs(
  phase: GamePhase,
  settings: RoomSettings,
): number | undefined {
  if (phase === "discussion") {
    return toMsFromSeconds(settings.discussionDuration);
  }
  if (phase === "publicVoting") {
    const duration = settings.publicVotingDuration;
    if (duration === null) return undefined;
    return toMsFromSeconds(duration ?? 45);
  }
  if (phase === "abilityPhase") {
    const duration = settings.abilityPhaseDuration;
    if (duration === null) return undefined;
    return toMsFromSeconds(duration ?? 30);
  }
  if (phase === "mafiaVoting") {
    const duration = settings.mafiaVotingDuration;
    if (duration === null) return undefined;
    return toMsFromSeconds(duration ?? 45);
  }
  return undefined;
}

export function shouldSkipAbilityPhase(
  counts: Pick<AliveCounts, "hasAliveSheikh" | "hasAliveGirl">,
): boolean {
  return !counts.hasAliveSheikh && !counts.hasAliveGirl;
}
