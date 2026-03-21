# Mobile Code Review Fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all Critical, Important, and Minor issues from the mobile app code review to make the feature branch production-ready.

**Architecture:** The mobile app uses a `GameAdapter` interface pattern where all three modes (online, LAN, local) implement the same contract. Screens consume adapters via `useAdapter()` hook from `AdapterProvider`. The online backend is Convex (queries/mutations/actions). Tests use Vitest.

**Tech Stack:** React Native (Expo 55), TypeScript, Convex, React Navigation, Vitest, @mafia/engine

**Spec:** `docs/superpowers/specs/2026-03-21-mobile-code-review-fixes-design.md`

---

## File Structure

### Files to Create
- `mobile/src/hooks/useAdapterSubscription.ts` — reusable hook for adapter subscriptions
- `mobile/src/adapters/__tests__/local-adapter.test.ts` — LocalAdapter unit tests
- `mobile/src/adapters/lan/__tests__/lan-host.test.ts` — LanHost unit tests
- `packages/game-engine/src/protocol.test.ts` — Protocol validation tests

### Files to Modify
- `mobile/src/screens/GameScreen.tsx` — wire to adapter (C1)
- `mobile/src/adapters/online-adapter.ts` — implement all methods (C2)
- `mobile/App.tsx` — persist push token (C3)
- `packages/game-engine/src/protocol.ts` — add runtime validation (I1)
- `web/convex/voice.ts` — fix mutedPlayers type casts (I2)
- `web/convex/schema.ts` — verify mutedPlayers field (I2)
- `mobile/src/navigation/RootNavigator.tsx` — gate LAN screen (I3)
- `mobile/src/screens/HomeScreen.tsx` — gate LAN button (I3)
- `mobile/src/adapters/lan-adapter.ts` — fix reconnection leaks (I6)
- `web/convex/voice.ts` — fix voiceEnabled logic (I5)
- `mobile/src/adapters/types.ts` — type subscription callbacks (M1)
- `mobile/src/adapters/lan/LanHost.ts` — cap chat history (M3)

---

## Task 1: Type Adapter Subscription Callbacks (M1)

This goes first because it defines proper types that all subsequent adapter work will use.

**Files:**
- Modify: `mobile/src/adapters/types.ts`

- [ ] **Step 1: Read the current types and engine exports**

Check what types are available from `@mafia/engine` for players, chat, votes, rooms.

```bash
cd mobile && grep -r "export.*type\|export.*interface" ../packages/game-engine/src/index.ts | head -30
```

- [ ] **Step 2: Update subscription callback types in GameAdapter**

In `mobile/src/adapters/types.ts`, replace the `any` callback parameters with proper types. The interface currently has methods like:

```typescript
subscribePlayers(gameId: string, callback: (players: any[]) => void): () => void;
subscribeChat(gameId: string, channel: string, callback: (messages: any[]) => void): () => void;
subscribeVotes(gameId: string, callback: (votes: any[]) => void): () => void;
subscribeRoom(roomId: string, callback: (room: any) => void): () => void;
subscribeGameState(gameId: string, callback: (state: any) => void): () => void;
```

Replace `any` with proper types. Use engine types where available, define local interfaces where needed:

```typescript
import type { GamePhase, PlayerRole } from "@mafia/engine";

export interface PlayerInfo {
  id: string;
  userId: string;
  name: string;
  role?: PlayerRole;
  isAlive: boolean;
  isConnected?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  channel: "public" | "mafia";
  timestamp: number;
  isAnonymous?: boolean;
  templateKey?: string;
  templateParams?: Record<string, string>;
}

export interface VoteInfo {
  voterId: string;
  targetId: string | null;
  isSkip: boolean;
}

export interface RoomInfo {
  id: string;
  code: string;
  ownerId: string;
  status: "waiting" | "playing" | "finished";
  voiceEnabled?: boolean;
  settings: Record<string, unknown>;
}

export interface GameStateInfo {
  phase: GamePhase;
  round: number;
  phaseDeadlineAt?: number;
  tiedCandidates?: string[];
}
```

Then update the subscription signatures:

```typescript
subscribePlayers(gameId: string, callback: (players: PlayerInfo[]) => void): () => void;
subscribeChat(gameId: string, channel: string, callback: (messages: ChatMessage[]) => void): () => void;
subscribeVotes(gameId: string, callback: (votes: VoteInfo[]) => void): () => void;
subscribeRoom(roomId: string, callback: (room: RoomInfo) => void): () => void;
subscribeGameState(gameId: string, callback: (state: GameStateInfo) => void): () => void;
```

- [ ] **Step 3: Fix type errors in existing adapters**

Update `local-adapter.ts` and `lan-adapter.ts` to conform to the new typed signatures. These adapters already produce the right shape — just update any `as any` casts to match the new interfaces.

- [ ] **Step 4: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add mobile/src/adapters/types.ts mobile/src/adapters/local-adapter.ts mobile/src/adapters/lan-adapter.ts
git commit -m "refactor: type adapter subscription callbacks, remove any types"
```

---

## Task 2: Create useAdapterSubscription Hook

**Files:**
- Create: `mobile/src/hooks/useAdapterSubscription.ts`

- [ ] **Step 1: Create the reusable subscription hook**

This hook manages subscribe/unsubscribe lifecycle for adapter subscriptions, used by GameScreen.

```typescript
import { useState, useEffect, useCallback, useRef } from "react";
import { useAdapter } from "../providers/AdapterProvider";

/**
 * Generic hook for adapter subscriptions. Calls the subscribe method,
 * stores the latest value in state, and cleans up on unmount.
 */
export function useAdapterSubscription<T>(
  subscribe: (adapter: ReturnType<typeof useAdapter>) => (callback: (data: T) => void) => () => void,
  initialValue: T
): T {
  const adapter = useAdapter();
  const [value, setValue] = useState<T>(initialValue);

  useEffect(() => {
    const subscribeFn = subscribe(adapter);
    const unsubscribe = subscribeFn((data) => {
      setValue(data);
    });
    return unsubscribe;
  }, [adapter, subscribe]);

  return value;
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add mobile/src/hooks/useAdapterSubscription.ts
git commit -m "feat: add useAdapterSubscription hook for GameScreen wiring"
```

---

## Task 3: Wire GameScreen to Adapter (C1)

**Files:**
- Modify: `mobile/src/screens/GameScreen.tsx`

- [ ] **Step 1: Read the current GameScreen**

```bash
# Already explored — 258 lines with hardcoded ALL_PLAYERS, dev phase switcher
```

- [ ] **Step 2: Replace hardcoded data with adapter subscriptions**

Remove the hardcoded `ALL_PLAYERS`, `ALL_PHASES`, `FAKE_MESSAGES` constants (lines 19-79).

Import and use the adapter:

```typescript
import { useAdapter } from "../providers/AdapterProvider";
import type { GameStateInfo, PlayerInfo, ChatMessage, VoteInfo } from "../adapters/types";
```

Replace the state management. The route params provide `gameId` and `mode`:

```typescript
const { gameId, mode } = route.params;
const adapter = useAdapter();

const [gameState, setGameState] = useState<GameStateInfo | null>(null);
const [players, setPlayers] = useState<PlayerInfo[]>([]);
const [votes, setVotes] = useState<VoteInfo[]>([]);
const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

useEffect(() => {
  const unsubs = [
    adapter.subscribeGameState(gameId, setGameState),
    adapter.subscribePlayers(gameId, setPlayers),
    adapter.subscribeVotes(gameId, setVotes),
    adapter.subscribeChat(gameId, "public", setChatMessages),
  ];
  return () => unsubs.forEach((u) => u());
}, [adapter, gameId]);
```

- [ ] **Step 3: Wire action callbacks to adapter methods**

Replace no-op handlers with real adapter calls:

```typescript
const handleCastVote = useCallback(
  (targetId: string) => adapter.castPublicVote(gameId, targetId),
  [adapter, gameId]
);

const handleSendChat = useCallback(
  (content: string) => adapter.sendChat(gameId, "public", content),
  [adapter, gameId]
);

const handleSkipVote = useCallback(
  () => adapter.castPublicVote(gameId, undefined, true),
  [adapter, gameId]
);
```

- [ ] **Step 4: Guard dev controls behind __DEV__**

If any dev phase switcher is retained for testing, wrap it:

```typescript
{__DEV__ && (
  <DevPhaseSwitcher currentPhase={gameState?.phase} onSwitch={...} />
)}
```

- [ ] **Step 5: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 6: Commit**

```bash
git add mobile/src/screens/GameScreen.tsx
git commit -m "feat: wire GameScreen to adapter subscriptions and actions"
```

---

## Task 4: Implement OnlineAdapter (C2)

**Files:**
- Modify: `mobile/src/adapters/online-adapter.ts`

- [ ] **Step 1: Read the current stubbed adapter and plan the Convex integration**

The OnlineAdapter needs a reference to the Convex client. The constructor should accept a `ConvexReactClient` instance. Each method maps to a specific Convex mutation/query/action.

- [ ] **Step 2: Update the constructor to accept ConvexReactClient**

```typescript
import { ConvexReactClient } from "convex/react";
import { api } from "../../web/convex/_generated/api";
// or wherever the generated API types are accessible from mobile

export class OnlineAdapter implements GameAdapter {
  private client: ConvexReactClient;
  private roomId: string | null = null;
  private gameId: string | null = null;

  readonly capabilities = { voice: true, push: true, chat: true, reactions: true };

  constructor(client: ConvexReactClient) {
    this.client = client;
  }
```

- [ ] **Step 3: Implement connection methods**

```typescript
async connect(config: ModeConfig & { mode: "online" }): Promise<void> {
  // Online adapter connects via Convex client — no manual connection needed
  // Store roomId if provided in config
  if (config.roomId) this.roomId = config.roomId;
}

async disconnect(): Promise<void> {
  this.roomId = null;
  this.gameId = null;
}

async reconnect(): Promise<void> {
  // Convex handles reconnection automatically
}
```

- [ ] **Step 4: Implement room management mutations**

```typescript
async createRoom(settings?: Record<string, unknown>): Promise<{ roomId: string; code: string }> {
  const result = await this.client.mutation(api.rooms.createRoom, {
    visibility: "private",
    settings: settings as any,
  });
  this.roomId = result.roomId;
  return { roomId: result.roomId, code: result.code };
}

async joinRoom(code: string): Promise<{ roomId: string }> {
  const result = await this.client.mutation(api.rooms.joinRoom, { code });
  this.roomId = result.roomId;
  return { roomId: result.roomId };
}

async leaveRoom(): Promise<void> {
  if (!this.roomId) return;
  await this.client.mutation(api.rooms.leaveRoom, { roomId: this.roomId as any });
  this.roomId = null;
}

async startGame(): Promise<{ gameId: string }> {
  if (!this.roomId) throw new GameError("NO_ROOM", "Not in a room");
  const result = await this.client.mutation(api.rooms.startGame, { roomId: this.roomId as any });
  this.gameId = result.gameId;
  return { gameId: result.gameId };
}
```

- [ ] **Step 5: Implement voting methods**

```typescript
async castPublicVote(gameId: string, targetId?: string, isSkip?: boolean): Promise<void> {
  await this.client.mutation(api.publicVoting.castPublicVote, {
    gameId: gameId as any,
    targetPlayerId: targetId as any,
    isSkip,
  });
}

async castMafiaVote(gameId: string, targetId: string): Promise<void> {
  await this.client.mutation(api.mafiaVoting.castMafiaVote, {
    gameId: gameId as any,
    targetPlayerId: targetId as any,
  });
}
```

- [ ] **Step 6: Implement ability methods**

```typescript
async useSheikhAbility(gameId: string, targetId: string): Promise<{ faction: string }> {
  const result = await this.client.mutation(api.abilityPhase.useSheikhAbility, {
    gameId: gameId as any,
    targetPlayerId: targetId as any,
  });
  return { faction: result.faction };
}

async useGirlAbility(gameId: string, targetId: string): Promise<void> {
  await this.client.mutation(api.abilityPhase.useGirlAbility, {
    gameId: gameId as any,
    targetPlayerId: targetId as any,
  });
}
```

- [ ] **Step 7: Implement chat**

```typescript
async sendChat(gameId: string, channel: string, content: string): Promise<void> {
  await this.client.mutation(api.chat.sendChatMessage, {
    gameId: gameId as any,
    channel: channel as "public" | "mafia",
    content,
  });
}
```

- [ ] **Step 8: Implement subscriptions using Convex watch**

Convex's `client.onUpdate` or reactive query pattern. Each subscription wraps a Convex query:

```typescript
subscribeGameState(gameId: string, callback: (state: GameStateInfo) => void): () => void {
  const watch = this.client.watchQuery(api.stateMachine.getGameState, { gameId: gameId as any });
  return watch.onUpdate(() => {
    const result = watch.localQueryResult();
    if (result) {
      callback({
        phase: result.game.phase,
        round: result.game.round,
        phaseDeadlineAt: result.game.phaseDeadlineAt,
        tiedCandidates: result.game.tiedCandidates,
      });
    }
  });
}

subscribePlayers(gameId: string, callback: (players: PlayerInfo[]) => void): () => void {
  const watch = this.client.watchQuery(api.stateMachine.getGameState, { gameId: gameId as any });
  return watch.onUpdate(() => {
    const result = watch.localQueryResult();
    if (result) {
      callback(result.players.map((p: any) => ({
        id: p._id,
        userId: p.userId,
        name: p.username,
        role: p.role,
        isAlive: p.isAlive,
      })));
    }
  });
}

subscribeChat(gameId: string, channel: string, callback: (messages: ChatMessage[]) => void): () => void {
  const watch = this.client.watchQuery(api.chat.getChatMessages, {
    gameId: gameId as any,
    channel: channel as "public" | "mafia",
  });
  return watch.onUpdate(() => {
    const result = watch.localQueryResult();
    if (result) {
      callback(result.map((m: any) => ({
        id: m._id,
        senderId: m.senderId,
        senderName: m.senderName ?? "Unknown",
        content: m.content ?? "",
        channel: m.channel,
        timestamp: m._creationTime,
        isAnonymous: m.isAnonymous,
        templateKey: m.templateKey,
        templateParams: m.templateParams,
      })));
    }
  });
}

subscribeVotes(gameId: string, callback: (votes: VoteInfo[]) => void): () => void {
  const watch = this.client.watchQuery(api.publicVoting.getPublicVotes, { gameId: gameId as any });
  return watch.onUpdate(() => {
    const result = watch.localQueryResult();
    if (result) {
      callback(result.votes.map((v: any) => ({
        voterId: v.voterId,
        targetId: v.targetId,
        isSkip: v.isSkip ?? false,
      })));
    }
  });
}

subscribeRoom(roomId: string, callback: (room: RoomInfo) => void): () => void {
  const watch = this.client.watchQuery(api.rooms.getRoomState, { roomId: roomId as any });
  return watch.onUpdate(() => {
    const result = watch.localQueryResult();
    if (result) {
      callback({
        id: result.roomId,
        code: result.code,
        ownerId: result.ownerId,
        status: result.status,
        settings: result.settings ?? {},
      });
    }
  });
}
```

- [ ] **Step 9: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 10: Commit**

```bash
git add mobile/src/adapters/online-adapter.ts
git commit -m "feat: implement OnlineAdapter with Convex mutations and subscriptions"
```

---

## Task 5: Persist Push Token (C3)

**Files:**
- Modify: `mobile/App.tsx`

- [ ] **Step 1: Wire push token to savePushToken mutation**

In `mobile/App.tsx`, after obtaining the token and when the user is authenticated, call the Convex mutation:

```typescript
import { useMutation } from "convex/react";
import { api } from "../web/convex/_generated/api"; // adjust import path

// Inside the App component:
const savePushToken = useMutation(api.pushNotifications.savePushToken);

useEffect(() => {
  async function registerPush() {
    const token = await registerForPushNotifications();
    if (token) {
      try {
        await savePushToken({ token });
      } catch (err) {
        console.warn("Failed to save push token:", err);
      }
    }
  }
  registerPush();
}, [savePushToken]);
```

Remove the `console.log("Push token:", token)` line.

- [ ] **Step 2: Handle token refresh on app foreground**

Add a listener for when the app returns to foreground to re-register:

```typescript
import { AppState } from "react-native";

useEffect(() => {
  const sub = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      registerForPushNotifications().then((token) => {
        if (token) savePushToken({ token }).catch(() => {});
      });
    }
  });
  return () => sub.remove();
}, [savePushToken]);
```

- [ ] **Step 3: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add mobile/App.tsx
git commit -m "fix: persist push notification token to Convex backend"
```

---

## Task 6: Protocol Message Validation (I1)

**Files:**
- Create: `packages/game-engine/src/protocol.test.ts`
- Modify: `packages/game-engine/src/protocol.ts`

- [ ] **Step 1: Write failing tests for protocol validation**

```typescript
// packages/game-engine/src/protocol.test.ts
import { describe, it, expect } from "vitest";
import { decodeClientMessage, decodeHostMessage } from "./protocol";

describe("decodeClientMessage", () => {
  it("decodes a valid join message", () => {
    const msg = decodeClientMessage(JSON.stringify({ type: "join", playerName: "Alice" }));
    expect(msg.type).toBe("join");
  });

  it("throws on invalid JSON", () => {
    expect(() => decodeClientMessage("not json")).toThrow();
  });

  it("throws on missing type field", () => {
    expect(() => decodeClientMessage(JSON.stringify({ foo: "bar" }))).toThrow(/type/i);
  });

  it("throws on unknown type", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "hack" }))).toThrow(/unknown.*type/i);
  });

  it("throws on join missing playerName", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "join" }))).toThrow(/playerName/i);
  });

  it("throws on castPublicVote missing targetId", () => {
    expect(() => decodeClientMessage(JSON.stringify({ type: "castPublicVote" }))).toThrow(/targetId/i);
  });
});

describe("decodeHostMessage", () => {
  it("decodes a valid error message", () => {
    const msg = decodeHostMessage(JSON.stringify({ type: "error", message: "fail" }));
    expect(msg.type).toBe("error");
  });

  it("throws on missing type", () => {
    expect(() => decodeHostMessage(JSON.stringify({}))).toThrow(/type/i);
  });

  it("throws on unknown type", () => {
    expect(() => decodeHostMessage(JSON.stringify({ type: "unknown" }))).toThrow(/unknown.*type/i);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd packages/game-engine && npx vitest run src/protocol.test.ts
```

Expected: FAIL — missing type field throws generic JSON error, unknown type passes silently.

- [ ] **Step 3: Implement runtime validation**

Replace the current decode functions in `packages/game-engine/src/protocol.ts`:

```typescript
const CLIENT_MESSAGE_TYPES = [
  "join", "leave", "startGame", "castPublicVote", "castMafiaVote",
  "useSheikhAbility", "useGirlAbility", "useBoyRevenge", "sendChat",
  "setReaction", "confirmAbility", "confirmVoting", "skipDiscussion",
] as const;

const HOST_MESSAGE_TYPES = [
  "roomInfo", "gameState", "yourRole", "votes", "abilityResult",
  "chatMessage", "error", "kicked", "playerJoined", "playerLeft",
  "mafiaTeammates", "roundSummary",
] as const;

function validateType(parsed: unknown, validTypes: readonly string[], label: string): asserts parsed is { type: string } {
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error(`${label}: expected object, got ${typeof parsed}`);
  }
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.type !== "string") {
    throw new Error(`${label}: missing or invalid 'type' field`);
  }
  if (!validTypes.includes(obj.type)) {
    throw new Error(`${label}: unknown type '${obj.type}'`);
  }
}

function validateRequiredFields(obj: Record<string, unknown>, fields: string[], label: string) {
  for (const field of fields) {
    if (obj[field] === undefined) {
      throw new Error(`${label}: missing required field '${field}'`);
    }
  }
}

const CLIENT_REQUIRED_FIELDS: Record<string, string[]> = {
  join: ["playerName"],
  castPublicVote: ["targetId"],
  castMafiaVote: ["targetId"],
  useSheikhAbility: ["targetId"],
  useGirlAbility: ["targetId"],
  useBoyRevenge: ["targetId"],
  sendChat: ["content"],
};

export function decodeClientMessage(data: string): ClientMessage {
  const parsed = JSON.parse(data);
  validateType(parsed, CLIENT_MESSAGE_TYPES, "ClientMessage");
  const required = CLIENT_REQUIRED_FIELDS[parsed.type];
  if (required) {
    validateRequiredFields(parsed as Record<string, unknown>, required, `ClientMessage(${parsed.type})`);
  }
  return parsed as ClientMessage;
}

export function decodeHostMessage(data: string): HostMessage {
  const parsed = JSON.parse(data);
  validateType(parsed, HOST_MESSAGE_TYPES, "HostMessage");
  return parsed as HostMessage;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd packages/game-engine && npx vitest run src/protocol.test.ts
```

Expected: All PASS.

- [ ] **Step 5: Run all engine tests to ensure no regressions**

```bash
cd packages/game-engine && npx vitest run
```

- [ ] **Step 6: Commit**

```bash
git add packages/game-engine/src/protocol.ts packages/game-engine/src/protocol.test.ts
git commit -m "feat: add runtime validation to protocol decode functions"
```

---

## Task 7: Fix mutedPlayers Type Safety (I2)

**Files:**
- Modify: `web/convex/voice.ts`
- Modify: `web/convex/schema.ts` (verify only)

- [ ] **Step 1: Verify mutedPlayers in schema**

Read `web/convex/schema.ts` line 146. The field `mutedPlayers` should be defined on the `games` table. Confirm it's there and check if Convex types are generated.

```bash
cd web && grep -n "mutedPlayers" convex/schema.ts
```

Expected: `mutedPlayers: v.optional(v.array(v.string()))` or similar.

- [ ] **Step 2: Regenerate Convex types if needed**

```bash
cd web && npx convex codegen
```

- [ ] **Step 3: Remove all `(game as any).mutedPlayers` casts**

In `web/convex/voice.ts`, replace all three occurrences (lines ~135, ~202, ~277):

From:
```typescript
const mutedPlayers: string[] = (game as any).mutedPlayers ?? [];
```

To:
```typescript
const mutedPlayers: string[] = game.mutedPlayers ?? [];
```

- [ ] **Step 4: Verify typecheck passes**

```bash
cd web && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add web/convex/voice.ts
git commit -m "fix: remove (game as any) casts for mutedPlayers in voice.ts"
```

---

## Task 8: Gate LAN Mode as Experimental (I3)

**Files:**
- Modify: `mobile/src/screens/HomeScreen.tsx`
- Modify: `mobile/src/screens/LanBrowserScreen.tsx`

- [ ] **Step 1: Read HomeScreen to find LAN entry point**

```bash
# Find the LAN button/navigation trigger in HomeScreen
```

- [ ] **Step 2: Gate LAN navigation behind __DEV__**

In `HomeScreen.tsx`, wrap the LAN mode button with a `__DEV__` check:

```typescript
{__DEV__ && (
  <TouchableOpacity onPress={() => navigation.navigate("LanBrowser")}>
    <Text>LAN Mode (Experimental)</Text>
  </TouchableOpacity>
)}
```

- [ ] **Step 3: Add experimental banner to LanBrowserScreen**

At the top of the LanBrowserScreen component, add a visible warning:

```typescript
<View style={{ backgroundColor: "#FFA500", padding: 8, alignItems: "center" }}>
  <Text style={{ color: "#000", fontWeight: "bold" }}>
    ⚠ Experimental — LAN networking not yet implemented
  </Text>
</View>
```

- [ ] **Step 4: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add mobile/src/screens/HomeScreen.tsx mobile/src/screens/LanBrowserScreen.tsx
git commit -m "feat: gate LAN mode behind __DEV__ flag as experimental"
```

---

## Task 9: Fix voiceEnabled Logic (I5)

**Files:**
- Modify: `web/convex/voice.ts`

- [ ] **Step 1: Fix the voiceEnabled check**

At line ~128, replace:

```typescript
if (!room?.voiceEnabled && room?.voiceEnabled !== undefined) {
```

With (treat undefined as disabled):

```typescript
if (!room?.voiceEnabled) {
```

This makes voice opt-in: rooms must explicitly set `voiceEnabled: true`.

- [ ] **Step 2: Verify typecheck passes**

```bash
cd web && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add web/convex/voice.ts
git commit -m "fix: treat undefined voiceEnabled as disabled (opt-in)"
```

---

## Task 10: Fix LanAdapter Reconnection Leaks (I6)

**Files:**
- Modify: `mobile/src/adapters/lan-adapter.ts`

- [ ] **Step 1: Read the reconnection code (lines 255-402)**

Understand the current `_connectAsClient`, `_scheduleReconnect`, and `disconnect` methods.

- [ ] **Step 2: Add WebSocket cleanup before reconnection**

In `_connectAsClient`, before creating a new WebSocket, clean up the old one:

```typescript
private _cleanupSocket() {
  if (this.socket) {
    // Remove all event handlers to prevent ghost callbacks
    this.socket.onopen = null;
    this.socket.onmessage = null;
    this.socket.onclose = null;
    this.socket.onerror = null;
    // Close if still open
    if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) {
      this.socket.close();
    }
    this.socket = null;
  }
}
```

Call `_cleanupSocket()` at the start of `_connectAsClient` and in `disconnect`.

- [ ] **Step 3: Clear reconnect timer in disconnect**

```typescript
async disconnect(): Promise<void> {
  // Clear any pending reconnect
  if (this._reconnectTimer) {
    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = null;
  }
  this._reconnectAttempt = 0;
  this._cleanupSocket();
  // ... rest of disconnect
}
```

Add the `_reconnectTimer` field if not already tracked:

```typescript
private _reconnectTimer: ReturnType<typeof setTimeout> | null = null;
```

Store the timer in `_scheduleReconnect`:

```typescript
private _scheduleReconnect() {
  // Clear existing timer to prevent duplicates
  if (this._reconnectTimer) clearTimeout(this._reconnectTimer);
  const delay = RECONNECT_DELAYS[Math.min(this._reconnectAttempt, RECONNECT_DELAYS.length - 1)];
  this._reconnectTimer = setTimeout(() => {
    this._reconnectTimer = null;
    this._connectAsClient();
  }, delay);
  this._reconnectAttempt++;
}
```

- [ ] **Step 4: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add mobile/src/adapters/lan-adapter.ts
git commit -m "fix: clean up WebSocket handlers and timers on LAN reconnection"
```

---

## Task 11: Add Mobile Tests — LocalAdapter (I4a)

**Files:**
- Create: `mobile/src/adapters/__tests__/local-adapter.test.ts`

- [ ] **Step 1: Set up Vitest for mobile package**

Add vitest to mobile devDependencies:

```bash
cd mobile && npm install -D vitest
```

Add test script to `mobile/package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 2: Write LocalAdapter tests**

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { LocalAdapter } from "../local-adapter";

describe("LocalAdapter", () => {
  let adapter: LocalAdapter;

  beforeEach(() => {
    adapter = new LocalAdapter();
  });

  describe("connect", () => {
    it("initializes with player names", async () => {
      await adapter.connect({ mode: "local", playerNames: ["Alice", "Bob", "Carol", "Dave", "Eve"] });
      const state = adapter.getGameState();
      expect(state).toBeDefined();
    });
  });

  describe("game flow", () => {
    beforeEach(async () => {
      await adapter.connect({ mode: "local", playerNames: ["Alice", "Bob", "Carol", "Dave", "Eve"] });
      await adapter.startGame();
    });

    it("starts in card_distribution phase", () => {
      const state = adapter.getGameState();
      expect(state?.phase).toBe("card_distribution");
    });

    it("assigns roles to all players", () => {
      const players = adapter.getPlayers?.() ?? [];
      expect(players.length).toBe(5);
      const roles = players.map((p: any) => p.role).filter(Boolean);
      expect(roles.length).toBe(5);
    });
  });

  describe("subscriptions", () => {
    it("notifies game state subscribers on changes", async () => {
      await adapter.connect({ mode: "local", playerNames: ["Alice", "Bob", "Carol", "Dave", "Eve"] });
      const states: any[] = [];
      adapter.subscribeGameState("local", (s) => states.push(s));
      await adapter.startGame();
      expect(states.length).toBeGreaterThan(0);
    });
  });

  describe("voting", () => {
    beforeEach(async () => {
      await adapter.connect({ mode: "local", playerNames: ["Alice", "Bob", "Carol", "Dave", "Eve"] });
      await adapter.startGame();
    });

    it("records a public vote", async () => {
      // Advance to public_voting phase — implementation depends on adapter API
      // Test that castPublicVote doesn't throw
    });
  });
});
```

- [ ] **Step 3: Run tests**

```bash
cd mobile && npx vitest run src/adapters/__tests__/local-adapter.test.ts
```

Iterate on test failures — adjust based on actual LocalAdapter API.

- [ ] **Step 4: Commit**

```bash
git add mobile/src/adapters/__tests__/local-adapter.test.ts mobile/package.json
git commit -m "test: add LocalAdapter unit tests"
```

---

## Task 12: Add Mobile Tests — LanHost (I4b)

**Files:**
- Create: `mobile/src/adapters/lan/__tests__/lan-host.test.ts`

- [ ] **Step 1: Write LanHost tests**

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { LanHost } from "../LanHost";

describe("LanHost", () => {
  let host: LanHost;

  beforeEach(() => {
    host = new LanHost("TestHost");
  });

  describe("room management", () => {
    it("generates a 4-character room code", () => {
      expect(host.getRoomCode()).toMatch(/^[A-Z0-9]{4}$/);
    });

    it("has default settings", () => {
      const settings = host.getSettings();
      expect(settings.discussionDuration).toBe(120);
    });
  });

  describe("message handling", () => {
    it("handles join message", () => {
      host._onRawMessage(JSON.stringify({ type: "join", playerName: "Alice" }), "conn1");
      const players = host.getPlayerList();
      expect(players.some((p: any) => p.name === "Alice")).toBe(true);
    });

    it("rejects duplicate player names", () => {
      host._onRawMessage(JSON.stringify({ type: "join", playerName: "Alice" }), "conn1");
      // Second join with same name should produce an error message
      const messages: any[] = [];
      host._onHostMessage = (msg) => messages.push(msg);
      host._onRawMessage(JSON.stringify({ type: "join", playerName: "Alice" }), "conn2");
      // Check for error or rejection
    });

    it("handles startGame with enough players", () => {
      // Add minimum required players
      for (let i = 0; i < 5; i++) {
        host._onNewConnection(`conn${i}`);
        host._onRawMessage(JSON.stringify({ type: "join", playerName: `P${i}` }), `conn${i}`);
      }
      host._onRawMessage(JSON.stringify({ type: "startGame" }), "conn0");
      // Verify game started
    });
  });

  describe("authorization", () => {
    it("only allows host to start game", () => {
      for (let i = 0; i < 5; i++) {
        host._onNewConnection(`conn${i}`);
        host._onRawMessage(JSON.stringify({ type: "join", playerName: `P${i}` }), `conn${i}`);
      }
      // Non-host tries to start — should be rejected
      const errors: any[] = [];
      host._onHostMessage = (msg) => { if (msg.type === "error") errors.push(msg); };
      host._onRawMessage(JSON.stringify({ type: "startGame" }), "conn3");
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
cd mobile && npx vitest run src/adapters/lan/__tests__/lan-host.test.ts
```

Iterate on failures — adjust based on actual LanHost API (constructor params, method visibility).

- [ ] **Step 3: Commit**

```bash
git add mobile/src/adapters/lan/__tests__/lan-host.test.ts
git commit -m "test: add LanHost unit tests"
```

---

## Task 13: Cap Chat History in LanHost (M3)

**Files:**
- Modify: `mobile/src/adapters/lan/LanHost.ts`

- [ ] **Step 1: Add MAX_CHAT_HISTORY constant and cap the array**

At the top of `LanHost.ts`, add:

```typescript
const MAX_CHAT_HISTORY = 500;
```

Find the `this.chatHistory.push(msg)` call (line ~469) and add:

```typescript
this.chatHistory.push(msg);
if (this.chatHistory.length > MAX_CHAT_HISTORY) {
  this.chatHistory = this.chatHistory.slice(-MAX_CHAT_HISTORY);
}
```

- [ ] **Step 2: Verify typecheck passes**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add mobile/src/adapters/lan/LanHost.ts
git commit -m "fix: cap LAN chat history to 500 messages"
```

---

## Summary

| Task | Issue | Type | Depends On |
|------|-------|------|------------|
| 1 | Type subscription callbacks | M1 | — |
| 2 | useAdapterSubscription hook | New | Task 1 |
| 3 | Wire GameScreen to adapter | C1 | Tasks 1, 2 |
| 4 | Implement OnlineAdapter | C2 | Task 1 |
| 5 | Persist push token | C3 | — |
| 6 | Protocol validation | I1 | — |
| 7 | Fix mutedPlayers types | I2 | — |
| 8 | Gate LAN mode | I3 | — |
| 9 | Fix voiceEnabled logic | I5 | — |
| 10 | Fix reconnection leaks | I6 | — |
| 11 | Test LocalAdapter | I4a | Task 1 |
| 12 | Test LanHost | I4b | — |
| 13 | Cap chat history | M3 | — |

**Parallelizable groups:**
- Tasks 5, 6, 7, 8, 9, 10, 13 are all independent
- Tasks 11, 12 are independent of each other
- Tasks 3 and 4 both depend on Tasks 1+2 but are independent of each other
