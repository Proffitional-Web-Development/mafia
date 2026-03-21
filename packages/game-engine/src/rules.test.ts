import { describe, expect, it } from "vitest";
import {
  getAutoMafiaCount,
  getMaxAllowedMafia,
  validateMafiaCount,
} from "./rules.js";

describe("getAutoMafiaCount", () => {
  it("returns 1 for 4 players", () => expect(getAutoMafiaCount(4)).toBe(1));
  it("returns 1 for 5 players", () => expect(getAutoMafiaCount(5)).toBe(1));
  it("returns 2 for 6 players", () => expect(getAutoMafiaCount(6)).toBe(2));
  it("returns 2 for 8 players", () => expect(getAutoMafiaCount(8)).toBe(2));
  it("returns 3 for 9 players", () => expect(getAutoMafiaCount(9)).toBe(3));
  it("returns 3 for 12 players", () => expect(getAutoMafiaCount(12)).toBe(3));
  it("returns 4 for 13 players", () => expect(getAutoMafiaCount(13)).toBe(4));
  it("returns 4 for 20 players", () => expect(getAutoMafiaCount(20)).toBe(4));
});

describe("getMaxAllowedMafia", () => {
  it("returns 1 for 4 players", () => expect(getMaxAllowedMafia(4)).toBe(1));
  it("returns 2 for 6 players", () => expect(getMaxAllowedMafia(6)).toBe(2));
  it("returns 3 for 8 players", () => expect(getMaxAllowedMafia(8)).toBe(3));
  it("uses max(1,...) for small counts", () =>
    expect(getMaxAllowedMafia(2)).toBe(1));
});

describe("validateMafiaCount", () => {
  it("accepts a valid count", () => {
    const result = validateMafiaCount(2, 8);
    expect(result.valid).toBe(true);
    expect(result.maxAllowed).toBe(3);
    expect(result.error).toBeUndefined();
  });

  it("rejects 0", () => {
    const result = validateMafiaCount(0, 8);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/at least 1/);
  });

  it("rejects count that meets or exceeds half", () => {
    const result = validateMafiaCount(4, 8);
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("rejects non-integer", () => {
    const result = validateMafiaCount(1.5, 6);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/integer/);
  });
});
