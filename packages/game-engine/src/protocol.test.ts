import { describe, it, expect } from "vitest";
import { decodeClientMessage, decodeHostMessage } from "./protocol.js";

// --- decodeClientMessage ---

describe("decodeClientMessage", () => {
  it("decodes a valid 'join' message", () => {
    const msg = decodeClientMessage(JSON.stringify({ type: "join", displayName: "Alice" }));
    expect(msg).toEqual({ type: "join", displayName: "Alice" });
  });

  it("decodes a valid 'leave' message", () => {
    const msg = decodeClientMessage(JSON.stringify({ type: "leave" }));
    expect(msg).toEqual({ type: "leave" });
  });

  it("decodes a valid 'castPublicVote' message", () => {
    const msg = decodeClientMessage(JSON.stringify({ type: "castPublicVote", targetId: "player-1" }));
    expect(msg).toEqual({ type: "castPublicVote", targetId: "player-1" });
  });

  it("decodes a valid 'kickPlayer' message", () => {
    const msg = decodeClientMessage(JSON.stringify({ type: "kickPlayer", playerId: "player-2" }));
    expect(msg).toEqual({ type: "kickPlayer", playerId: "player-2" });
  });

  it("decodes a valid 'sendChat' message", () => {
    const msg = decodeClientMessage(
      JSON.stringify({ type: "sendChat", channel: "public", text: "hello" })
    );
    expect(msg).toEqual({ type: "sendChat", channel: "public", text: "hello" });
  });

  it("throws on invalid JSON", () => {
    expect(() => decodeClientMessage("not json{{{")).toThrow();
  });

  it("throws when 'type' field is missing", () => {
    expect(() => decodeClientMessage(JSON.stringify({ displayName: "Alice" }))).toThrow(
      /missing.*type/i
    );
  });

  it("throws when 'type' field is not a string", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: 42 }))).toThrow(/missing.*type/i);
  });

  it("throws for unknown type", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "explode" }))).toThrow(
      /unknown.*type/i
    );
  });

  // Required field checks
  it("throws when 'join' is missing displayName", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "join" }))).toThrow(/displayName/i);
  });

  it("throws when 'castPublicVote' is missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "castPublicVote" }))).toThrow(
      /targetId/i
    );
  });

  it("throws when 'castMafiaVote' is missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "castMafiaVote" }))).toThrow(
      /targetId/i
    );
  });

  it("throws when 'useSheikhAbility' is missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "useSheikhAbility" }))).toThrow(
      /targetId/i
    );
  });

  it("throws when 'useGirlAbility' is missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "useGirlAbility" }))).toThrow(
      /targetId/i
    );
  });

  it("throws when 'boyRevenge' is missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "boyRevenge" }))).toThrow(/targetId/i);
  });

  it("throws when 'kickPlayer' is missing playerId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "kickPlayer" }))).toThrow(/playerId/i);
  });

  it("throws when 'sendChat' is missing channel", () => {
    expect(() =>
      decodeClientMessage(JSON.stringify({ type: "sendChat", text: "hi" }))
    ).toThrow(/channel/i);
  });

  it("throws when 'sendChat' is missing text", () => {
    expect(() =>
      decodeClientMessage(JSON.stringify({ type: "sendChat", channel: "public" }))
    ).toThrow(/text/i);
  });

  it("throws when 'sendReaction' is missing emoji", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "sendReaction" }))).toThrow(/emoji/i);
  });

  it("throws when 'updateSettings' is missing settings", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "updateSettings" }))).toThrow(
      /settings/i
    );
  });
});

// --- decodeHostMessage ---

describe("decodeHostMessage", () => {
  it("decodes a valid 'roomInfo' message", () => {
    const payload = {
      type: "roomInfo",
      roomCode: "ABC1",
      settings: {},
      players: [{ id: "p1", name: "Alice" }],
    };
    const msg = decodeHostMessage(JSON.stringify(payload));
    expect(msg.type).toBe("roomInfo");
  });

  it("decodes a valid 'error' message", () => {
    const msg = decodeHostMessage(JSON.stringify({ type: "error", message: "oops" }));
    expect(msg).toEqual({ type: "error", message: "oops" });
  });

  it("decodes a valid 'kicked' message", () => {
    const msg = decodeHostMessage(JSON.stringify({ type: "kicked" }));
    expect(msg).toEqual({ type: "kicked" });
  });

  it("throws on invalid JSON", () => {
    expect(() => decodeHostMessage("{bad")).toThrow();
  });

  it("throws when 'type' field is missing", () => {
    expect(() => decodeHostMessage(JSON.stringify({ message: "hi" }))).toThrow(/missing.*type/i);
  });

  it("throws for unknown type", () => {
    expect(() => decodeHostMessage(JSON.stringify({ type: "nope" }))).toThrow(/unknown.*type/i);
  });

  // Required field checks
  it("throws when 'roomInfo' is missing roomCode", () => {
    expect(() =>
      decodeHostMessage(JSON.stringify({ type: "roomInfo", settings: {}, players: [] }))
    ).toThrow(/roomCode/i);
  });

  it("throws when 'gameState' is missing state", () => {
    expect(() =>
      decodeHostMessage(JSON.stringify({ type: "gameState", players: [] }))
    ).toThrow(/state/i);
  });

  it("throws when 'playerJoined' is missing playerId", () => {
    expect(() =>
      decodeHostMessage(JSON.stringify({ type: "playerJoined", displayName: "Bob" }))
    ).toThrow(/playerId/i);
  });

  it("throws when 'playerLeft' is missing playerId", () => {
    expect(() => decodeHostMessage(JSON.stringify({ type: "playerLeft" }))).toThrow(/playerId/i);
  });

  it("throws when 'error' is missing message", () => {
    expect(() => decodeHostMessage(JSON.stringify({ type: "error" }))).toThrow(/message/i);
  });
});
