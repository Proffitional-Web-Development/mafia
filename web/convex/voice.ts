"use node";

import { ConvexError, v } from "convex/values";

import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  type MutationCtx,
} from "./_generated/server";
import { requireAuthUserId } from "./lib/auth";
import { createParticipantToken, getRoomService } from "./lib/livekit";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getCanPublish(
  phase: string,
  role: string,
  isAlive: boolean,
  isMutedByOwner: boolean,
): boolean {
  if (!isAlive) return false;
  if (isMutedByOwner) return false;
  switch (phase) {
    case "discussion":
      return true;
    case "mafiaVoting":
      return role === "mafia";
    case "publicVoting":
    case "abilityPhase":
    case "resolution":
    case "endCheck":
    case "cardDistribution":
      return false;
    case "finished":
      return true;
    default:
      return false;
  }
}

async function requireRoomOwner(
  ctx: MutationCtx,
  gameId: Id<"games">,
  userId: Id<"users">,
) {
  const game = await ctx.db.get(gameId);
  if (!game) throw new ConvexError("Game not found");
  const room = await ctx.db.get(game.roomId);
  if (!room) throw new ConvexError("Room not found");
  if (room.ownerId !== userId) throw new ConvexError("Not the room owner");
  return { game, room };
}

// ---------------------------------------------------------------------------
// Internal queries
// ---------------------------------------------------------------------------

export const getGameWithPlayers = internalQuery({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const game = await ctx.db.get(gameId);
    if (!game) return null;
    const room = await ctx.db.get(game.roomId);
    const players = await ctx.db
      .query("players")
      .withIndex("by_gameId", (q) => q.eq("gameId", gameId))
      .collect();
    const userMap: Record<string, string> = {};
    for (const p of players) {
      const user = await ctx.db.get(p.userId);
      userMap[p._id] = user?.displayName ?? user?.username ?? p.userId;
    }
    return { game, room, players, userMap };
  },
});

export const getPlayerInGame = internalQuery({
  args: { gameId: v.id("games"), userId: v.id("users") },
  handler: async (ctx, { gameId, userId }) => {
    return ctx.db
      .query("players")
      .withIndex("by_gameId_userId", (q) =>
        q.eq("gameId", gameId).eq("userId", userId),
      )
      .first();
  },
});

// ---------------------------------------------------------------------------
// Internal mutations for muted state
// ---------------------------------------------------------------------------

export const setMutedPlayers = internalMutation({
  args: { gameId: v.id("games"), mutedPlayers: v.array(v.string()) },
  handler: async (ctx, { gameId, mutedPlayers }) => {
    await ctx.db.patch(gameId, { mutedPlayers });
  },
});

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/**
 * Player requests a LiveKit voice token when joining a game.
 * Returns { token, url } so the mobile client can connect to the room.
 */
export const getVoiceToken = action({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");
    const userId = identity.subject.split("|")[0] as Id<"users">;

    const data = await ctx.runQuery(internal.voice.getGameWithPlayers, {
      gameId,
    });
    if (!data) throw new ConvexError("Game not found");
    const { game, room, players, userMap } = data;

    if (!room?.voiceEnabled && room?.voiceEnabled !== undefined) {
      throw new ConvexError("Voice chat is disabled for this room");
    }

    const player = players.find((p) => p.userId === userId);
    if (!player) throw new ConvexError("Not a player in this game");

    const mutedPlayers: string[] = (game as any).mutedPlayers ?? [];
    const isMutedByOwner = mutedPlayers.includes(player._id);
    const canPublish = getCanPublish(
      game.phase,
      player.role,
      player.isAlive,
      isMutedByOwner,
    );

    const livekitRoomName = `mafia-${gameId}`;
    const participantName = userMap[player._id] ?? player._id;

    const token = await createParticipantToken(
      livekitRoomName,
      player._id,
      participantName,
      canPublish,
    );

    return {
      token,
      url: process.env.LIVEKIT_URL ?? "",
    };
  },
});

/**
 * Internal action called on phase transitions to update all participant permissions.
 */
export const updateVoicePermissions = internalAction({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    await ctx.runAction(internal.voice.syncLivekitPermissions, { gameId });
  },
});

/**
 * Owner toggles voice enabled/disabled for the room.
 */
export const toggleRoomVoice = mutation({
  args: { gameId: v.id("games"), enabled: v.boolean() },
  handler: async (ctx, { gameId, enabled }) => {
    const userId = await requireAuthUserId(ctx);
    const { game, room } = await requireRoomOwner(ctx, gameId, userId);
    await ctx.db.patch(room._id, { voiceEnabled: enabled });
    await ctx.scheduler.runAfter(0, internal.voice.syncLivekitPermissions, {
      gameId,
    });
  },
});

/**
 * Owner mutes or unmutes a specific player.
 */
export const mutePlayer = mutation({
  args: {
    gameId: v.id("games"),
    playerId: v.id("players"),
    muted: v.boolean(),
  },
  handler: async (ctx, { gameId, playerId, muted }) => {
    const userId = await requireAuthUserId(ctx);
    await requireRoomOwner(ctx, gameId, userId);

    const game = await ctx.db.get(gameId);
    if (!game) throw new ConvexError("Game not found");

    const mutedPlayers: string[] = (game as any).mutedPlayers ?? [];
    const alreadyMuted = mutedPlayers.includes(playerId);

    let updated: string[];
    if (muted && !alreadyMuted) {
      updated = [...mutedPlayers, playerId];
    } else if (!muted && alreadyMuted) {
      updated = mutedPlayers.filter((id) => id !== playerId);
    } else {
      return; // no change
    }

    await ctx.db.patch(gameId, { mutedPlayers: updated });
    await ctx.scheduler.runAfter(0, internal.voice.syncLivekitPermissions, {
      gameId,
    });
  },
});

/**
 * Owner mutes all players immediately.
 */
export const muteAll = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const userId = await requireAuthUserId(ctx);
    await requireRoomOwner(ctx, gameId, userId);

    const players = await ctx.db
      .query("players")
      .withIndex("by_gameId", (q) => q.eq("gameId", gameId))
      .collect();

    const mutedPlayers = players.map((p) => p._id);
    await ctx.db.patch(gameId, { mutedPlayers });
    await ctx.scheduler.runAfter(0, internal.voice.syncLivekitPermissions, {
      gameId,
    });
  },
});

/**
 * Owner clears all mutes, restoring phase-based permissions.
 */
export const unmuteAll = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const userId = await requireAuthUserId(ctx);
    await requireRoomOwner(ctx, gameId, userId);

    await ctx.db.patch(gameId, { mutedPlayers: [] });
    await ctx.scheduler.runAfter(0, internal.voice.syncLivekitPermissions, {
      gameId,
    });
  },
});

/**
 * Internal action: reads game state and calls LiveKit API to update all
 * participant permissions based on current phase, alive status, and owner mutes.
 */
export const syncLivekitPermissions = internalAction({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    const data = await ctx.runQuery(internal.voice.getGameWithPlayers, {
      gameId,
    });
    if (!data) return;
    const { game, room, players } = data;

    // If voice is explicitly disabled for the room, mute everyone
    const voiceEnabled = room?.voiceEnabled !== false;

    const roomService = getRoomService();
    const livekitRoomName = `mafia-${gameId}`;
    const mutedPlayers: string[] = (game as any).mutedPlayers ?? [];

    for (const player of players) {
      const isMutedByOwner = mutedPlayers.includes(player._id);
      const canPublish =
        voiceEnabled &&
        getCanPublish(game.phase, player.role, player.isAlive, isMutedByOwner);

      try {
        await roomService.updateParticipant(
          livekitRoomName,
          player._id,
          undefined,
          {
            canPublish,
            canSubscribe: true,
          },
        );
      } catch {
        // Participant may not be connected yet — ignore gracefully
      }
    }
  },
});
