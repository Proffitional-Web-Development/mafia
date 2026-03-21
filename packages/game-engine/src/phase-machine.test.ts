import { describe, expect, it } from "vitest";
import type { RoomSettings } from "./types.js";
import {
  getDeadlineMs,
  getNextPhase,
  isTimedPhase,
  shouldSkipAbilityPhase,
} from "./phase-machine.js";

const defaultSettings: RoomSettings = {
  discussionDuration: 120,
  maxPlayers: 12,
  enableSheikh: true,
  enableGirl: true,
  enableBoy: true,
  memeLevel: "normal",
  isPublic: false,
  publicVotingDuration: 45,
  abilityPhaseDuration: 30,
  mafiaVotingDuration: 45,
};

describe("getNextPhase", () => {
  it("lobby → cardDistribution", () =>
    expect(getNextPhase("lobby")).toBe("cardDistribution"));
  it("cardDistribution → discussion", () =>
    expect(getNextPhase("cardDistribution")).toBe("discussion"));
  it("discussion → publicVoting", () =>
    expect(getNextPhase("discussion")).toBe("publicVoting"));
  it("publicVoting → abilityPhase", () =>
    expect(getNextPhase("publicVoting")).toBe("abilityPhase"));
  it("abilityPhase → mafiaVoting", () =>
    expect(getNextPhase("abilityPhase")).toBe("mafiaVoting"));
  it("mafiaVoting → resolution", () =>
    expect(getNextPhase("mafiaVoting")).toBe("resolution"));
  it("resolution → endCheck", () =>
    expect(getNextPhase("resolution")).toBe("endCheck"));
  it("endCheck → discussion (loop)", () =>
    expect(getNextPhase("endCheck")).toBe("discussion"));
});

describe("isTimedPhase", () => {
  it("discussion is timed", () => expect(isTimedPhase("discussion")).toBe(true));
  it("publicVoting is timed", () =>
    expect(isTimedPhase("publicVoting")).toBe(true));
  it("abilityPhase is timed", () =>
    expect(isTimedPhase("abilityPhase")).toBe(true));
  it("mafiaVoting is timed", () =>
    expect(isTimedPhase("mafiaVoting")).toBe(true));
  it("lobby is not timed", () => expect(isTimedPhase("lobby")).toBe(false));
  it("resolution is not timed", () =>
    expect(isTimedPhase("resolution")).toBe(false));
});

describe("getDeadlineMs", () => {
  it("discussion uses discussionDuration", () => {
    expect(getDeadlineMs("discussion", defaultSettings)).toBe(120_000);
  });

  it("publicVoting uses publicVotingDuration", () => {
    expect(getDeadlineMs("publicVoting", defaultSettings)).toBe(45_000);
  });

  it("returns undefined when duration is null (unlimited)", () => {
    const settings: RoomSettings = {
      ...defaultSettings,
      publicVotingDuration: null,
    };
    expect(getDeadlineMs("publicVoting", settings)).toBeUndefined();
  });

  it("lobby returns undefined", () => {
    expect(getDeadlineMs("lobby", defaultSettings)).toBeUndefined();
  });
});

describe("shouldSkipAbilityPhase", () => {
  it("skips when no sheikh and no girl", () =>
    expect(
      shouldSkipAbilityPhase({ hasAliveSheikh: false, hasAliveGirl: false }),
    ).toBe(true));

  it("does not skip when sheikh is alive", () =>
    expect(
      shouldSkipAbilityPhase({ hasAliveSheikh: true, hasAliveGirl: false }),
    ).toBe(false));

  it("does not skip when girl is alive", () =>
    expect(
      shouldSkipAbilityPhase({ hasAliveSheikh: false, hasAliveGirl: true }),
    ).toBe(false));
});
