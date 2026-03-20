import { describe, expect, it } from "vitest";
import { ROOM_CODE_CHARS, ROOM_CODE_LENGTH } from "./constants.js";
import { generateRoomCode, validateDuration } from "./room-validation.js";

describe("generateRoomCode", () => {
  it("returns a string of length 6", () => {
    expect(generateRoomCode().length).toBe(ROOM_CODE_LENGTH);
  });

  it("only uses valid characters", () => {
    const code = generateRoomCode();
    for (const char of code) {
      expect(ROOM_CODE_CHARS).toContain(char);
    }
  });

  it("does not include I, O, 0, 1", () => {
    for (let i = 0; i < 100; i++) {
      const code = generateRoomCode();
      expect(code).not.toMatch(/[IO01]/);
    }
  });
});

describe("validateDuration", () => {
  it("accepts valid discussion duration (10-600)", () => {
    expect(() => validateDuration("Discussion", 120)).not.toThrow();
    expect(() => validateDuration("Discussion", 10)).not.toThrow();
    expect(() => validateDuration("Discussion", 600)).not.toThrow();
  });

  it("rejects discussion duration < 10", () => {
    expect(() => validateDuration("Discussion", 9)).toThrow();
  });

  it("rejects discussion duration > 600", () => {
    expect(() => validateDuration("Discussion", 601)).toThrow();
  });

  it("accepts valid other duration (5-600)", () => {
    expect(() => validateDuration("Public Voting", 45)).not.toThrow();
    expect(() => validateDuration("Public Voting", 5)).not.toThrow();
    expect(() => validateDuration("Public Voting", 600)).not.toThrow();
  });

  it("rejects other duration < 5", () => {
    expect(() => validateDuration("Public Voting", 4)).toThrow();
  });

  it("rejects other duration > 600", () => {
    expect(() => validateDuration("Mafia Voting", 601)).toThrow();
  });

  it("allows null (unlimited)", () => {
    expect(() => validateDuration("Public Voting", null)).not.toThrow();
  });

  it("allows undefined", () => {
    expect(() => validateDuration("Public Voting", undefined)).not.toThrow();
  });
});
