import { describe, expect, it } from "vitest";
import {
  MAX_PUBLIC_RUNOFF_SUBROUNDS,
  resolveMafiaVoting,
  resolvePublicVoting,
  tallyVotes,
} from "./voting.js";

describe("MAX_PUBLIC_RUNOFF_SUBROUNDS", () => {
  it("equals 1", () => expect(MAX_PUBLIC_RUNOFF_SUBROUNDS).toBe(1));
});

describe("tallyVotes", () => {
  it("counts votes by targetId", () => {
    const votes = [
      { targetId: "a" },
      { targetId: "a" },
      { targetId: "b" },
    ];
    const tally = tallyVotes(votes);
    expect(tally.get("a")).toBe(2);
    expect(tally.get("b")).toBe(1);
  });

  it("ignores votes without targetId", () => {
    const tally = tallyVotes([{}, { targetId: "a" }]);
    expect(tally.size).toBe(1);
  });
});

describe("resolvePublicVoting", () => {
  it("single leader → eliminate", () => {
    const votes = [
      { targetId: "a" },
      { targetId: "a" },
      { targetId: "b" },
    ];
    const result = resolvePublicVoting(votes, 0);
    expect(result.eliminated).toBe("a");
    expect(result.runoffStarted).toBe(false);
  });

  it("tie at subRound < MAX → runoff", () => {
    const votes = [{ targetId: "a" }, { targetId: "b" }];
    const result = resolvePublicVoting(votes, 0);
    expect(result.runoffStarted).toBe(true);
    expect(result.eliminated).toBeNull();
    expect(result.runoffCandidates).toEqual(expect.arrayContaining(["a", "b"]));
  });

  it("tie at subRound === MAX → no elimination", () => {
    const votes = [{ targetId: "a" }, { targetId: "b" }];
    const result = resolvePublicVoting(votes, MAX_PUBLIC_RUNOFF_SUBROUNDS);
    expect(result.noElimination).toBe(true);
    expect(result.runoffStarted).toBe(false);
  });

  it("no votes → no elimination", () => {
    const result = resolvePublicVoting([], 0);
    expect(result.noElimination).toBe(true);
    expect(result.eliminated).toBeNull();
  });

  it("skip votes >= max votes → no elimination", () => {
    const votes = [
      { targetId: "a" },
      { isSkip: true },
    ];
    const result = resolvePublicVoting(votes, 0);
    expect(result.noElimination).toBe(true);
  });
});

describe("resolveMafiaVoting", () => {
  it("single leader → eliminate", () => {
    const votes = [{ targetId: "a" }, { targetId: "a" }, { targetId: "b" }];
    const result = resolveMafiaVoting(votes);
    expect(result.eliminated).toBe("a");
    expect(result.wasRandomTieBreak).toBe(false);
  });

  it("tie → random pick from tied", () => {
    const votes = [{ targetId: "a" }, { targetId: "b" }];
    const result = resolveMafiaVoting(votes);
    expect(["a", "b"]).toContain(result.eliminated);
    expect(result.wasRandomTieBreak).toBe(true);
    expect(result.tiedPlayerIds).toEqual(expect.arrayContaining(["a", "b"]));
  });

  it("no votes → null", () => {
    const result = resolveMafiaVoting([]);
    expect(result.eliminated).toBeNull();
  });
});
