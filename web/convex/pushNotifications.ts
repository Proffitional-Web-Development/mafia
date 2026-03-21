"use node";
import { internalAction, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuthUserId } from "./lib/auth";

export const sendPushNotification = internalAction({
  args: {
    tokens: v.array(v.string()),
    title: v.string(),
    body: v.string(),
    data: v.optional(v.any()),
  },
  handler: async (_ctx, { tokens, title, body, data }) => {
    if (tokens.length === 0) return;
    const messages = tokens.map((token) => ({
      to: token,
      title,
      body,
      data: data ?? {},
      sound: "default" as const,
      channelId: "game",
    }));
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });
  },
});

export const savePushToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireAuthUserId(ctx);
    const user = await ctx.db.get(userId);
    const tokens = user?.pushTokens ?? [];
    if (!tokens.includes(token)) {
      await ctx.db.patch(userId, { pushTokens: [...tokens, token] });
    }
  },
});
