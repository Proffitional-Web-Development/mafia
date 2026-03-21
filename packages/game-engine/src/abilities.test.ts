import { describe, expect, it } from "vitest";
import {
  BOY_REVENGE_MS,
  canUseAbility,
  checkGirlProtection,
  isAbilityPhaseComplete,
  isBoyRevengeEligible,
  toFaction,
} from "./abilities.js";

describe("BOY_REVENGE_MS", () => {
  it("equals 30000", () => expect(BOY_REVENGE_MS).toBe(30_000));
});

describe("toFaction", () => {
  it("mafia role → mafia faction", () =>
    expect(toFaction("mafia")).toBe("mafia"));
  it("citizen role → citizens faction", () =>
    expect(toFaction("citizen")).toBe("citizens"));
  it("sheikh role → citizens faction", () =>
    expect(toFaction("sheikh")).toBe("citizens"));
  it("girl role → citizens faction", () =>
    expect(toFaction("girl")).toBe("citizens"));
  it("boy role → citizens faction", () =>
    expect(toFaction("boy")).toBe("citizens"));
});

describe("canUseAbility", () => {
  it("allows sheikh to investigate alive target", () => {
    const result = canUseAbility("sheikh", "actor1", "target1", true, true);
    expect(result.allowed).toBe(true);
  });

  it("disallows sheikh to investigate themselves", () => {
    const result = canUseAbility("sheikh", "p1", "p1", true, true);
    expect(result.allowed).toBe(false);
  });

  it("disallows if actor is dead", () => {
    const result = canUseAbility("girl", "a", "b", false, true);
    expect(result.allowed).toBe(false);
  });

  it("disallows if target is dead", () => {
    const result = canUseAbility("girl", "a", "b", true, false);
    expect(result.allowed).toBe(false);
  });

  it("disallows citizen role", () => {
    const result = canUseAbility("citizen", "a", "b", true, true);
    expect(result.allowed).toBe(false);
  });
});

describe("isAbilityPhaseComplete", () => {
  it("complete when no sheikh and no girl alive", () => {
    expect(isAbilityPhaseComplete([], false, false)).toBe(true);
  });

  it("incomplete when sheikh alive but no confirmed action", () => {
    expect(isAbilityPhaseComplete([], true, false)).toBe(false);
  });

  it("complete when sheikh confirms action", () => {
    const actions = [{ role: "sheikh" as const, confirmed: true }];
    expect(isAbilityPhaseComplete(actions, true, false)).toBe(true);
  });

  it("incomplete when girl alive but not confirmed", () => {
    const actions = [{ role: "sheikh" as const, confirmed: true }];
    expect(isAbilityPhaseComplete(actions, true, true)).toBe(false);
  });
});

describe("checkGirlProtection", () => {
  it("returns true when girl protected the target", () => {
    expect(checkGirlProtection("player1", { targetId: "player1" })).toBe(true);
  });

  it("returns false when girl protected different target", () => {
    expect(checkGirlProtection("player1", { targetId: "player2" })).toBe(false);
  });

  it("returns false when no girl action", () => {
    expect(checkGirlProtection("player1", undefined)).toBe(false);
  });
});

describe("isBoyRevengeEligible", () => {
  it("eligible when boy eliminated this round", () => {
    expect(isBoyRevengeEligible({ isAlive: false, eliminatedAtRound: 3 }, 3)).toBe(true);
  });

  it("not eligible when boy alive", () => {
    expect(isBoyRevengeEligible({ isAlive: true, eliminatedAtRound: 3 }, 3)).toBe(false);
  });

  it("not eligible when eliminated in different round", () => {
    expect(isBoyRevengeEligible({ isAlive: false, eliminatedAtRound: 2 }, 3)).toBe(false);
  });
});
