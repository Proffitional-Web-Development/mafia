import { describe, expect, it } from "vitest";
import type { PlayerState } from "./types.js";
import { getAliveCounts, getWinnerFaction } from "./win-conditions.js";

function p(
  id: string,
  role: PlayerState["role"],
  isAlive: boolean,
): PlayerState {
  return { id, role, isAlive };
}

describe("getAliveCounts", () => {
  it("counts alive mafia and citizens", () => {
    const players = [
      p("1", "mafia", true),
      p("2", "citizen", true),
      p("3", "citizen", false),
    ];
    const counts = getAliveCounts(players);
    expect(counts.aliveMafia).toBe(1);
    expect(counts.aliveCitizens).toBe(1);
    expect(counts.alivePlayers.length).toBe(2);
  });

  it("detects sheikh, girl, boy alive", () => {
    const players = [
      p("1", "sheikh", true),
      p("2", "girl", true),
      p("3", "boy", true),
      p("4", "mafia", true),
    ];
    const counts = getAliveCounts(players);
    expect(counts.hasAliveSheikh).toBe(true);
    expect(counts.hasAliveGirl).toBe(true);
    expect(counts.hasAliveBoy).toBe(true);
  });

  it("sheikh/girl/boy count as citizens", () => {
    const players = [
      p("1", "sheikh", true),
      p("2", "mafia", true),
    ];
    const counts = getAliveCounts(players);
    expect(counts.aliveCitizens).toBe(1);
    expect(counts.aliveMafia).toBe(1);
  });
});

describe("getWinnerFaction", () => {
  it("citizens win when no mafia alive", () => {
    const players = [p("1", "citizen", true), p("2", "mafia", false)];
    expect(getWinnerFaction(players)).toBe("citizens");
  });

  it("mafia wins when mafia >= citizens", () => {
    const players = [p("1", "mafia", true), p("2", "citizen", true)];
    expect(getWinnerFaction(players)).toBe("mafia");
  });

  it("returns null when game is ongoing", () => {
    const players = [
      p("1", "mafia", true),
      p("2", "citizen", true),
      p("3", "citizen", true),
    ];
    expect(getWinnerFaction(players)).toBeNull();
  });
});
