import { describe, it, expect, beforeEach, vi } from "vitest";
import { LocalAdapter } from "../local-adapter";
import type { GameState, PlayerInfo, VoteInfo } from "../types";

// Helper: create an adapter connected with N player names
async function makeAdapter(playerNames: string[]): Promise<LocalAdapter> {
  const adapter = new LocalAdapter();
  await adapter.connect({ mode: "local", playerNames });
  return adapter;
}

// Helper: collect all emitted values from a subscription
function collect<T>(
  subscribe: (cb: (v: T) => void) => () => void,
): { values: T[]; unsubscribe: () => void } {
  const values: T[] = [];
  const unsubscribe = subscribe((v) => values.push(v));
  return { values, unsubscribe };
}

// ─────────────────────────────────────────────────────────────────────────────
// Connection
// ─────────────────────────────────────────────────────────────────────────────

describe("Connection", () => {
  it("connects with player names and starts in lobby phase", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie"]);
    const state = adapter.getGameState();
    expect(state.phase).toBe("lobby");
    expect(state.round).toBe(0);
  });

  it("getMyPlayerId returns null (pass-the-phone)", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    expect(adapter.getMyPlayerId()).toBeNull();
  });

  it("capabilities are all false", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    expect(adapter.capabilities).toEqual({
      voice: false,
      push: false,
      chat: false,
      reactions: false,
    });
  });

  it("getPlayerName returns the name at the given index", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie"]);
    expect(adapter.getPlayerName(0)).toBe("Alice");
    expect(adapter.getPlayerName(1)).toBe("Bob");
    expect(adapter.getPlayerName(2)).toBe("Charlie");
  });

  it("getPlayerName returns fallback for out-of-range index", async () => {
    const adapter = await makeAdapter(["Alice"]);
    expect(adapter.getPlayerName(99)).toBe("Player 100");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Game start
// ─────────────────────────────────────────────────────────────────────────────

describe("startGame", () => {
  it("transitions to cardDistribution phase", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    const state = adapter.getGameState();
    expect(state.phase).toBe("cardDistribution");
    expect(state.round).toBe(1);
  });

  it("assigns a role to every player", async () => {
    const players = ["Alice", "Bob", "Charlie", "Dave", "Eve"];
    const adapter = await makeAdapter(players);
    await adapter.startGame();
    const states = adapter.getPlayerStates();
    expect(states).toHaveLength(players.length);
    for (const ps of states) {
      expect(ps.role).toBeTruthy();
      expect(ps.isAlive).toBe(true);
    }
  });

  it("assigns IDs with the local- prefix", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie"]);
    await adapter.startGame();
    const states = adapter.getPlayerStates();
    for (const ps of states) {
      expect(ps.id).toMatch(/^local-\d+$/);
    }
  });

  it("resets votes and actions on restart", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    // manually advance past cardDistribution so votes could exist
    await adapter.skipPhase(); // → discussion
    await adapter.startGame();
    const state = adapter.getGameState();
    expect(state.phase).toBe("cardDistribution");
    expect(state.round).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Subscriptions
// ─────────────────────────────────────────────────────────────────────────────

describe("subscribeGameState", () => {
  it("calls callback immediately with current state", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    const { values, unsubscribe } = collect<GameState>((cb) =>
      adapter.subscribeGameState(cb),
    );
    expect(values).toHaveLength(1);
    expect(values[0].phase).toBe("lobby");
    unsubscribe();
  });

  it("notifies on startGame", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const { values, unsubscribe } = collect<GameState>((cb) =>
      adapter.subscribeGameState(cb),
    );
    await adapter.startGame();
    expect(values.length).toBeGreaterThanOrEqual(2);
    expect(values[values.length - 1].phase).toBe("cardDistribution");
    unsubscribe();
  });

  it("unsubscribe stops further notifications", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const { values, unsubscribe } = collect<GameState>((cb) =>
      adapter.subscribeGameState(cb),
    );
    unsubscribe();
    await adapter.startGame();
    // Only the initial immediate call should be present
    expect(values).toHaveLength(1);
  });
});

describe("subscribePlayers", () => {
  it("calls callback immediately with empty player list before startGame", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    const { values, unsubscribe } = collect<PlayerInfo[]>((cb) =>
      adapter.subscribePlayers(cb),
    );
    expect(values).toHaveLength(1);
    expect(values[0]).toHaveLength(0);
    unsubscribe();
  });

  it("notifies with player list after startGame", async () => {
    const names = ["Alice", "Bob", "Charlie", "Dave", "Eve"];
    const adapter = await makeAdapter(names);
    const { values, unsubscribe } = collect<PlayerInfo[]>((cb) =>
      adapter.subscribePlayers(cb),
    );
    await adapter.startGame();
    const last = values[values.length - 1];
    expect(last).toHaveLength(names.length);
    expect(last[0].name).toBe("Alice");
    expect(last[0].isAlive).toBe(true);
    unsubscribe();
  });
});

describe("subscribeVotes", () => {
  it("calls callback immediately with empty votes", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    const { values, unsubscribe } = collect<VoteInfo[]>((cb) =>
      adapter.subscribeVotes(cb),
    );
    expect(values).toHaveLength(1);
    expect(values[0]).toHaveLength(0);
    unsubscribe();
  });
});

describe("subscribeChat", () => {
  it("immediately emits empty array and returns unsubscribe", async () => {
    const adapter = await makeAdapter(["Alice"]);
    const received: unknown[][] = [];
    const unsub = adapter.subscribeChat((msgs) => received.push(msgs));
    expect(received).toHaveLength(1);
    expect(received[0]).toHaveLength(0);
    // calling unsub should not throw
    expect(() => unsub()).not.toThrow();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Phase transitions
// ─────────────────────────────────────────────────────────────────────────────

describe("Phase transitions via skipPhase", () => {
  it("cardDistribution → discussion", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    expect(adapter.getGameState().phase).toBe("cardDistribution");
    await adapter.skipPhase();
    expect(adapter.getGameState().phase).toBe("discussion");
  });

  it("discussion → publicVoting", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    await adapter.skipPhase(); // → discussion
    await adapter.skipPhase(); // → publicVoting
    expect(adapter.getGameState().phase).toBe("publicVoting");
  });

  it("round increments when cycling back to discussion", async () => {
    // Use 5 players; skip through an entire round without elimination
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    await adapter.skipPhase(); // cardDistribution → discussion
    await adapter.skipPhase(); // discussion → publicVoting
    await adapter.skipPhase(); // publicVoting → abilityPhase (or mafiaVoting if skipped)

    // Keep skipping until we reach discussion again
    let iterations = 0;
    while (adapter.getGameState().phase !== "discussion" && iterations < 10) {
      await adapter.skipPhase();
      iterations++;
    }
    expect(adapter.getGameState().phase).toBe("discussion");
    expect(adapter.getGameState().round).toBe(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Voting
// ─────────────────────────────────────────────────────────────────────────────

describe("Public voting", () => {
  // Helper: advance adapter to publicVoting phase
  async function reachPublicVoting(adapter: LocalAdapter) {
    await adapter.startGame();
    await adapter.skipPhase(); // cardDistribution → discussion
    await adapter.skipPhase(); // discussion → publicVoting
  }

  it("castPublicVote records vote and notifies vote subscribers", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const { values: voteValues, unsubscribe } = collect<VoteInfo[]>((cb) =>
      adapter.subscribeVotes(cb),
    );

    await reachPublicVoting(adapter);

    const states = adapter.getPlayerStates();
    const voter = states[0];
    const target = states[1];

    adapter.setCurrentVoter(voter.id);
    await adapter.castPublicVote(target.id);

    const latest = voteValues[voteValues.length - 1];
    expect(latest.some((v) => v.voterId === voter.id && v.targetId === target.id)).toBe(true);
    unsubscribe();
  });

  it("casting a second vote replaces the first", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const { values: voteValues, unsubscribe } = collect<VoteInfo[]>((cb) =>
      adapter.subscribeVotes(cb),
    );

    await reachPublicVoting(adapter);
    const states = adapter.getPlayerStates();
    const voter = states[0];

    adapter.setCurrentVoter(voter.id);
    await adapter.castPublicVote(states[1].id);
    await adapter.castPublicVote(states[2].id);

    const latest = voteValues[voteValues.length - 1];
    const voterVotes = latest.filter((v) => v.voterId === voter.id);
    expect(voterVotes).toHaveLength(1);
    expect(voterVotes[0].targetId).toBe(states[2].id);
    unsubscribe();
  });

  it("skipPublicVote records a skip (no targetId)", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const { values: voteValues, unsubscribe } = collect<VoteInfo[]>((cb) =>
      adapter.subscribeVotes(cb),
    );

    await reachPublicVoting(adapter);
    const voter = adapter.getPlayerStates()[0];

    adapter.setCurrentVoter(voter.id);
    await adapter.skipPublicVote();

    const latest = voteValues[voteValues.length - 1];
    const voterVote = latest.find((v) => v.voterId === voter.id);
    expect(voterVote).toBeDefined();
    expect(voterVote!.isSkip).toBe(true);
    expect(voterVote!.targetId).toBeNull();
    unsubscribe();
  });

  it("confirmPublicVoting with no majority advances phase", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await reachPublicVoting(adapter);

    // No votes cast — confirm should advance past publicVoting
    await adapter.confirmPublicVoting();
    const phase = adapter.getGameState().phase;
    expect(["abilityPhase", "mafiaVoting", "resolution", "endCheck", "discussion"]).toContain(phase);
  });

  it("confirmPublicVoting with majority eliminates target player", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await reachPublicVoting(adapter);

    const states = adapter.getPlayerStates();
    const target = states[0];

    // 3 out of 5 vote for the same target — majority
    for (let i = 1; i <= 3; i++) {
      adapter.setCurrentVoter(states[i].id);
      await adapter.castPublicVote(target.id);
    }

    await adapter.confirmPublicVoting();

    // advancePhase() resets lastEliminatedId, so check player state directly
    const updatedStates = adapter.getPlayerStates();
    const eliminatedPlayer = updatedStates.find((p) => p.id === target.id);
    expect(eliminatedPlayer?.isAlive).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Local-only helpers
// ─────────────────────────────────────────────────────────────────────────────

describe("getPlayerRole", () => {
  it("returns a role for each player after startGame", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    for (let i = 0; i < 5; i++) {
      const { role } = adapter.getPlayerRole(i);
      expect(role).toBeTruthy();
    }
  });

  it("throws for an out-of-range index", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    await adapter.startGame();
    expect(() => adapter.getPlayerRole(99)).toThrow();
  });

  it("mafia players have mafiaTeammates list", async () => {
    // With enough players there will be at least one mafia member
    const names = Array.from({ length: 8 }, (_, i) => `Player${i}`);
    const adapter = await makeAdapter(names);
    await adapter.startGame();

    const states = adapter.getPlayerStates();
    const mafiaPlayers = states.filter((p) => p.role === "mafia");
    // At least one mafia expected in 8-player game
    expect(mafiaPlayers.length).toBeGreaterThan(0);

    for (const mp of mafiaPlayers) {
      const idx = parseInt(mp.id.split("-")[1], 10);
      const { mafiaTeammates } = adapter.getPlayerRole(idx);
      // mafiaTeammates is defined (may be empty if only one mafia)
      expect(Array.isArray(mafiaTeammates)).toBe(true);
    }
  });
});

describe("subscribeRoom", () => {
  it("initial status is waiting (lobby phase)", async () => {
    const adapter = await makeAdapter(["Alice", "Bob"]);
    let roomInfo: ReturnType<typeof adapter["_toRoomInfo"]> | undefined;
    // subscribeRoom is public
    const unsub = adapter.subscribeRoom((r) => { roomInfo = r; });
    expect(roomInfo?.status).toBe("waiting");
    unsub();
  });

  it("status changes to playing after startGame", async () => {
    const adapter = await makeAdapter(["Alice", "Bob", "Charlie", "Dave", "Eve"]);
    const rooms: { status: string }[] = [];
    const unsub = adapter.subscribeRoom((r) => rooms.push(r));
    await adapter.startGame();
    const last = rooms[rooms.length - 1];
    expect(last.status).toBe("playing");
    unsub();
  });
});
