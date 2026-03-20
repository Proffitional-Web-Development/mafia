# Plan 3: Voice Chat System (LiveKit)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate LiveKit for real-time voice chat in online mode with automatic phase-based muting and owner moderation controls.

**Architecture:** LiveKit SFU server (self-hosted via Docker or LiveKit Cloud). Convex actions generate participant tokens with phase-appropriate permissions. Phase transitions trigger Convex actions that update LiveKit room participant permissions via LiveKit Server SDK.

**Tech Stack:** LiveKit Server (Docker), `@livekit/react-native`, `livekit-server-sdk` (Convex actions), expo-dev-client

**Depends on:** Plan 2 (mobile app shell)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md` — Voice Chat System section

---

### Task 1: LiveKit Server Setup

**Files:**
- Modify: `docker-compose.yml` (if self-hosted) or create LiveKit Cloud account
- Create: `web/convex/lib/livekit.ts`

- [ ] **Step 1: Set up LiveKit**

Option A — Self-hosted (add to existing Docker infrastructure):
```yaml
# Add to docker-compose.yml
livekit:
  image: livekit/livekit-server:latest
  ports:
    - "7880:7880"
    - "7881:7881"
    - "7882:7882/udp"
  environment:
    - LIVEKIT_KEYS=APIKey:APISecret
  restart: unless-stopped
```

Option B — LiveKit Cloud: Create account at cloud.livekit.io, get API key + secret.

- [ ] **Step 2: Create LiveKit helper in Convex**

`web/convex/lib/livekit.ts`:
```typescript
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";

const LIVEKIT_URL = process.env.LIVEKIT_URL!;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY!;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET!;

export function createParticipantToken(
  roomName: string,
  participantId: string,
  participantName: string,
  canPublish: boolean,
): string {
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: participantId,
    name: participantName,
  });
  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish,
    canSubscribe: true,
    canPublishData: false,
  });
  return token.toJwt();
}

export function getRoomService(): RoomServiceClient {
  return new RoomServiceClient(LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
}
```

- [ ] **Step 3: Add env vars to Convex deployment**

```bash
npx convex env set LIVEKIT_URL "wss://your-livekit-url"
npx convex env set LIVEKIT_API_KEY "your-api-key"
npx convex env set LIVEKIT_API_SECRET "your-api-secret"
```

- [ ] **Step 4: Commit**

```bash
git add web/convex/lib/livekit.ts
git commit -m "feat: add LiveKit server helper for token generation"
```

---

### Task 2: Convex Voice Token & Room Management

**Files:**
- Create: `web/convex/voice.ts`

- [ ] **Step 1: Create voice.ts with token generation action**

`web/convex/voice.ts`:
```typescript
"use node";
import { action, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { createParticipantToken, getRoomService } from "./lib/livekit";

// Player requests a voice token when joining a game
export const getVoiceToken = action({
  args: { gameId: v.id("games"), roomId: v.id("rooms") },
  handler: async (ctx, { gameId, roomId }) => {
    const userId = await ctx.auth.getUserIdentity();
    if (!userId) throw new Error("Not authenticated");

    // Fetch game and player state
    const game = await ctx.runQuery(/* internal query for game state */);
    const player = await ctx.runQuery(/* internal query for player */);
    const room = await ctx.runQuery(/* internal query for room settings */);

    if (!player || !player.isAlive) throw new Error("Not a valid player");
    if (!room.voiceEnabled) throw new Error("Voice chat disabled");

    const canPublish = getCanPublish(game.phase, player.role, player.isAlive);
    const livekitRoomName = `mafia-${gameId}`;

    return createParticipantToken(livekitRoomName, player._id, player.displayName, canPublish);
  },
});

// Called by state machine on phase transitions to update all participant permissions
export const updateVoicePermissions = internalAction({
  args: { gameId: v.id("games"), phase: v.string() },
  handler: async (ctx, { gameId, phase }) => {
    const players = await ctx.runQuery(/* internal query for all players */);
    const roomService = getRoomService();
    const livekitRoomName = `mafia-${gameId}`;

    for (const player of players) {
      const canPublish = getCanPublish(phase, player.role, player.isAlive);
      await roomService.updateParticipant(livekitRoomName, player._id, undefined, {
        canPublish,
        canSubscribe: true,
      });
    }
  },
});

function getCanPublish(phase: string, role: string, isAlive: boolean): boolean {
  if (!isAlive) return false;
  switch (phase) {
    case "discussion":
      return true; // all alive can speak
    case "mafiaVoting":
      return role === "mafia"; // only mafia can speak
    case "publicVoting":
    case "abilityPhase":
    case "resolution":
    case "endCheck":
    case "cardDistribution":
      return false; // silence
    case "finished":
      return true; // everyone can talk post-game
    default:
      return false;
  }
}
```

- [ ] **Step 2: Hook into state machine phase transitions**

Modify `web/convex/stateMachine.ts` `transitionCore()` to call `updateVoicePermissions` internal action after each phase change.

- [ ] **Step 3: Commit**

```bash
git add web/convex/voice.ts web/convex/stateMachine.ts
git commit -m "feat: voice token generation and phase-based permission updates"
```

---

### Task 3: Owner Voice Moderation (Convex)

**Files:**
- Modify: `web/convex/voice.ts`
- Modify: `web/convex/schema.ts` (add voiceEnabled to rooms, mutedPlayers to games)

- [ ] **Step 1: Add voice fields to schema**

Add to `rooms` table: `voiceEnabled: v.optional(v.boolean())` (default true)
Add to `games` table: `mutedPlayers: v.optional(v.array(v.id("players")))` (owner-muted list)

- [ ] **Step 2: Add moderation mutations to voice.ts**

```typescript
// Toggle voice for entire room
// NOTE: These are mutations for DB state + schedule internal actions for LiveKit API calls
export const toggleRoomVoice = mutation({
  args: { roomId: v.id("rooms"), enabled: v.boolean() },
  handler: async (ctx, { roomId, enabled }) => {
    // verify caller is room owner
    await ctx.db.patch(roomId, { voiceEnabled: enabled });
    // If disabling, mute all participants via LiveKit
  },
});

// Mute/unmute specific player
// Pattern: mutation updates DB → schedules internalAction for LiveKit HTTP call
export const mutePlayer = mutation({
  args: { gameId: v.id("games"), playerId: v.id("players"), muted: v.boolean() },
  handler: async (ctx, { gameId, playerId, muted }) => {
    // verify caller is room owner
    // update mutedPlayers array in DB
    // schedule internal action: ctx.scheduler.runAfter(0, internal.voice.syncLivekitPermissions, { gameId })
  },
});

// Mute all players
export const muteAll = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    // verify caller is room owner
    // set all players as muted in DB
    // schedule internal action for LiveKit sync
  },
});

// Unmute all (restore phase-based permissions)
export const unmuteAll = mutation({
  args: { gameId: v.id("games") },
  handler: async (ctx, { gameId }) => {
    // clear mutedPlayers list in DB
    // schedule internal action to restore phase-based permissions via LiveKit
  },
});

// Internal action that makes the actual LiveKit API call (HTTP)
// export const syncLivekitPermissions = internalAction({ ... })
```

- [ ] **Step 3: Update getCanPublish to respect owner mutes**

Owner mutes take priority over phase rules. If player is in `mutedPlayers`, `canPublish = false` regardless of phase.

- [ ] **Step 4: Commit**

```bash
git add web/convex/voice.ts web/convex/schema.ts
git commit -m "feat: owner voice moderation — toggle, mute individual, mute all"
```

---

### Task 4: LiveKit React Native Integration

**Files:**
- Create: `mobile/src/voice/VoiceProvider.tsx`
- Create: `mobile/src/voice/useVoice.ts`
- Modify: `mobile/App.tsx`

- [ ] **Step 1: Install LiveKit React Native**

```bash
cd mobile
npx expo install @livekit/react-native @livekit/components-react expo-dev-client
pnpm add @livekit/react-native-webrtc
```

- [ ] **Step 2: Create VoiceProvider**

`mobile/src/voice/VoiceProvider.tsx`:
```typescript
import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { Room, RoomEvent, Track } from "@livekit/react-native";
import { useMutation } from "convex/react";

interface VoiceState {
  isConnected: boolean;
  isMuted: boolean;
  activeSpeakers: string[];
  toggleMute: () => void;
  connect: (gameId: string, roomId: string) => Promise<void>;
  disconnect: () => void;
}

const VoiceContext = createContext<VoiceState | null>(null);

export function VoiceProvider({ children }: { children: ReactNode }) {
  const [room] = useState(() => new Room());
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  useEffect(() => {
    room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      setActiveSpeakers(speakers.map((s) => s.identity));
    });

    return () => {
      room.disconnect();
    };
  }, [room]);

  const connect = useCallback(
    async (gameId: string, roomId: string) => {
      // Get token from Convex action
      // const token = await getVoiceToken({ gameId, roomId });
      // await room.connect(LIVEKIT_URL, token);
      // setIsConnected(true);
    },
    [room],
  );

  const disconnect = useCallback(() => {
    room.disconnect();
    setIsConnected(false);
  }, [room]);

  const toggleMute = useCallback(() => {
    const localParticipant = room.localParticipant;
    if (localParticipant) {
      const enabled = localParticipant.isMicrophoneEnabled;
      localParticipant.setMicrophoneEnabled(!enabled);
      setIsMuted(enabled);
    }
  }, [room]);

  return (
    <VoiceContext.Provider value={{ isConnected, isMuted, activeSpeakers, toggleMute, connect, disconnect }}>
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used within VoiceProvider");
  return ctx;
}
```

- [ ] **Step 3: Wrap app in VoiceProvider**

- [ ] **Step 4: Commit**

```bash
git add mobile/src/voice/
git commit -m "feat(mobile): LiveKit voice provider with connect/disconnect/mute"
```

---

### Task 5: Voice UI Components

**Files:**
- Create: `mobile/src/components/game/VoiceBar.tsx`
- Create: `mobile/src/components/game/SpeakingIndicator.tsx`
- Create: `mobile/src/components/game/VoiceModerationControls.tsx`

- [ ] **Step 1: Create VoiceBar**

`mobile/src/components/game/VoiceBar.tsx`:
- Fixed bar at bottom of game screen
- Self-mute toggle button (mic icon)
- Speaker toggle button
- Active speaker names scrolling
- "Voice Off" banner when owner disabled voice

- [ ] **Step 2: Create SpeakingIndicator**

`mobile/src/components/game/SpeakingIndicator.tsx`:
- Glow effect around player avatar when speaking
- Audio level visualization (subtle ring pulse)
- Integrates with PlayerCircle — wraps PlayerAvatar

- [ ] **Step 3: Create VoiceModerationControls**

`mobile/src/components/game/VoiceModerationControls.tsx`:
- Only visible to room owner
- Mute icon overlay on each player avatar (tap to toggle)
- "Mute All" / "Unmute All" buttons
- "Disable Voice" toggle in room settings
- Visual feedback: muted players show red mic-off badge

- [ ] **Step 4: Integrate into GameScreen**

Add VoiceBar to GameScreen (online mode only, based on adapter capabilities).
Add SpeakingIndicator to PlayerCircle.
Add VoiceModerationControls to owner's view.

- [ ] **Step 5: Auto-connect voice on game start**

In GameScreen, call `voice.connect(gameId, roomId)` when game starts and mode is online.
Call `voice.disconnect()` on game end or leave.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/components/game/VoiceBar.tsx mobile/src/components/game/SpeakingIndicator.tsx mobile/src/components/game/VoiceModerationControls.tsx mobile/src/screens/GameScreen.tsx
git commit -m "feat(mobile): voice UI — bar, speaking indicators, moderation"
```

---

### Task 6: End-to-End Voice Test

- [ ] **Step 1: Test with two devices**

1. Both join same online game
2. Verify voice connects on game start
3. During discussion: both can speak, see speaking indicators
4. During mafia voting: only mafia can speak
5. Owner mutes a player: verify muted indicator + cannot speak
6. Owner disables voice: verify "Voice Off" banner

- [ ] **Step 2: Fix any issues**

- [ ] **Step 3: Commit**

```bash
git commit -m "fix(mobile): voice chat fixes from integration testing"
```
