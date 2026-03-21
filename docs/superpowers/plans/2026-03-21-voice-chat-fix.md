# Voice Chat Fix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the stub LiveKit room in VoiceProvider with the real `@livekit/react-native` SDK so voice chat works on custom dev builds.

**Architecture:** Install LiveKit React Native packages, call `registerGlobals()` at module level, replace `StubRoom`/`StubParticipant` with the real `Room` class from LiveKit, use `RoomEvent` enum for properly typed event handlers.

**Tech Stack:** React Native (Expo 55), @livekit/react-native, @livekit/react-native-webrtc, Convex

**Spec:** `docs/superpowers/specs/2026-03-21-voice-chat-fix-design.md`

---

## File Structure

### Files to Modify
- `mobile/package.json` — add LiveKit dependencies
- `mobile/src/voice/VoiceProvider.tsx` — replace stub with real LiveKit SDK

---

## Task 1: Install LiveKit Dependencies

**Files:**
- Modify: `mobile/package.json`

- [ ] **Step 1: Install packages**

```bash
cd E:/self/mafia/.worktrees/mobile-app && pnpm add @livekit/react-native @livekit/react-native-webrtc --filter mobile
```

- [ ] **Step 2: Verify installation**

```bash
cd E:/self/mafia/.worktrees/mobile-app/mobile && node -e "require.resolve('@livekit/react-native')" && echo "OK"
```

- [ ] **Step 3: Commit**

```bash
git add mobile/package.json pnpm-lock.yaml
git commit -m "chore: add @livekit/react-native and webrtc dependencies"
```

---

## Task 2: Replace Stub with Real LiveKit SDK

**Files:**
- Modify: `mobile/src/voice/VoiceProvider.tsx`

- [ ] **Step 1: Read the current VoiceProvider**

Read `mobile/src/voice/VoiceProvider.tsx` (177 lines). The file has:
- Lines 31-43: `StubParticipant` and `StubRoom` interfaces
- Lines 45-77: `createStubRoom()` factory function
- Lines 83-90: `VoiceState` interface (keep this unchanged)
- Lines 98-170: `VoiceProvider` component using `StubRoom`
- Lines 125, 129: TypeScript errors from event handler type mismatches

- [ ] **Step 2: Replace the entire file**

Replace the full contents of `mobile/src/voice/VoiceProvider.tsx` with:

```typescript
/**
 * VoiceProvider — LiveKit voice chat context for Mafia online mode.
 *
 * Uses @livekit/react-native for real WebRTC voice communication.
 * Requires expo-dev-client (custom dev build) — will not work in Expo Go.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAction } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { Room, RoomEvent } from "@livekit/react-native";
import { registerGlobals } from "@livekit/react-native-webrtc";
import type { RemoteParticipant, Participant } from "@livekit/react-native";

// Register WebRTC globals — must be called before any Room usage
registerGlobals();

// When convex generate runs, replace with: import { api } from "../../convex/_generated/api"
const getVoiceTokenRef = makeFunctionReference<
  "action",
  { gameId: string },
  { token: string; url: string }
>("voice:getVoiceToken");

// ---------------------------------------------------------------------------
// Context types
// ---------------------------------------------------------------------------

export interface VoiceState {
  isConnected: boolean;
  isMuted: boolean;
  activeSpeakers: string[];
  toggleMute: () => void;
  connect: (gameId: string) => Promise<void>;
  disconnect: () => void;
}

const VoiceContext = createContext<VoiceState | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function VoiceProvider({ children }: { children: ReactNode }) {
  const roomRef = useRef(new Room());
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  const getVoiceToken = useAction(getVoiceTokenRef);

  useEffect(() => {
    const room = roomRef.current;

    const handleActiveSpeakers = (speakers: Participant[]) => {
      setActiveSpeakers(speakers.map((s) => s.identity));
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setActiveSpeakers([]);
    };

    room.on(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
    room.on(RoomEvent.Disconnected, handleDisconnected);

    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
      room.off(RoomEvent.Disconnected, handleDisconnected);
      room.disconnect();
    };
  }, []);

  const connect = useCallback(
    async (gameId: string) => {
      try {
        const result = await getVoiceToken({ gameId: gameId as any });
        await roomRef.current.connect(result.url, result.token);
        // Enable microphone after connecting
        await roomRef.current.localParticipant.setMicrophoneEnabled(true);
        setIsConnected(true);
        setIsMuted(false);
      } catch (err) {
        console.error("[VoiceProvider] Failed to connect voice:", err);
      }
    },
    [getVoiceToken],
  );

  const disconnect = useCallback(() => {
    roomRef.current.disconnect();
    setIsConnected(false);
    setActiveSpeakers([]);
  }, []);

  const toggleMute = useCallback(async () => {
    const participant = roomRef.current.localParticipant;
    if (!participant) return;
    const newEnabled = participant.isMicrophoneEnabled;
    await participant.setMicrophoneEnabled(!newEnabled);
    setIsMuted(newEnabled);
  }, []);

  return (
    <VoiceContext.Provider
      value={{ isConnected, isMuted, activeSpeakers, toggleMute, connect, disconnect }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoiceContext(): VoiceState {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoiceContext must be used within VoiceProvider");
  return ctx;
}
```

**Key changes from stub:**
- `import { Room, RoomEvent } from "@livekit/react-native"` replaces all stub types
- `registerGlobals()` called at module level (required by LiveKit RN)
- `new Room()` replaces `createStubRoom()`
- `RoomEvent.ActiveSpeakersChanged` replaces string `"ActiveSpeakersChanged"` — fixes TS errors
- `RoomEvent.Disconnected` replaces string `"Disconnected"` — fixes TS errors
- `handleActiveSpeakers` properly typed as `(speakers: Participant[])` instead of `(speakers: unknown[])`
- `toggleMute` is now `async` since `setMicrophoneEnabled` returns a Promise on the real SDK
- `connect` enables microphone after connecting
- No `StubRoom`, `StubParticipant`, or `createStubRoom` — all removed

- [ ] **Step 3: Check for any other files importing stub types**

```bash
cd E:/self/mafia/.worktrees/mobile-app && grep -r "StubRoom\|StubParticipant\|createStubRoom" mobile/src/
```

Expected: no results (only VoiceProvider used them).

- [ ] **Step 4: Check if useVoice.ts exists and needs updating**

```bash
cat mobile/src/voice/useVoice.ts 2>/dev/null || echo "NOT_FOUND"
```

If it exists and re-exports from VoiceProvider, verify it still works with the unchanged `VoiceState` interface.

- [ ] **Step 5: Verify typecheck**

```bash
cd mobile && npx tsc --noEmit
```

Expected: the 2 pre-existing VoiceProvider errors should be GONE. No new errors should appear (except possibly LiveKit types needing `@types/` packages — if so, check the LiveKit docs for React Native type setup).

**If TypeScript errors occur** with LiveKit imports:
- Check if `@livekit/react-native` exports `Room`, `RoomEvent`, `Participant` directly
- If not, check `@livekit/react-native/dist/index` or similar
- The exact import path may vary by version — read `node_modules/@livekit/react-native/dist/index.d.ts` to find exports

- [ ] **Step 6: Commit**

```bash
git add mobile/src/voice/VoiceProvider.tsx
git commit -m "feat: replace LiveKit stub with real @livekit/react-native SDK"
```

---

## Summary

| Task | Description | Depends On |
|------|-------------|------------|
| 1 | Install LiveKit dependencies | — |
| 2 | Replace stub with real SDK | Task 1 |
