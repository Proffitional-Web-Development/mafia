# Mobile App Code Review Fixes — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app
**Source:** Code review of commits 4889869..a904031

## Overview

This spec addresses all issues found during code review of the mobile app feature branch. Tasks are ordered by severity and dependency — Critical fixes first (they unblock everything), then Important fixes, then Minor cleanup.

---

## Critical Fixes

### C1: Wire GameScreen to the Adapter

**Problem:** `GameScreen.tsx` renders hardcoded `ALL_PLAYERS` data and a dev phase switcher. It does not consume the `GameAdapter` or `AdapterProvider`. The central screen is non-functional.

**Solution:**
- Remove hardcoded `ALL_PLAYERS` and static phase state
- Consume `AdapterProvider` context to get the active adapter
- Subscribe to `subscribeGameState`, `subscribePlayers`, `subscribeVotes`, `subscribeChat`, `subscribeRoom` via the adapter
- Wire all action callbacks (`castPublicVote`, `sendChat`, etc.) to adapter methods
- Guard any retained dev controls behind `__DEV__`

**Files:** `mobile/src/screens/GameScreen.tsx`

### C2: Implement OnlineAdapter

**Problem:** Every method in `online-adapter.ts` throws `GameError("NOT_IMPLEMENTED")`. Subscriptions return no-op callbacks. The adapter pattern is bypassed for online mode.

**Solution:**
- Accept a `ConvexReactClient` instance in the constructor
- Implement subscriptions by wrapping Convex query watchers into the callback pattern defined in `GameAdapter`
- Implement mutations (`createRoom`, `joinRoom`, `startGame`, `castPublicVote`, `sendChat`, etc.) by calling corresponding Convex mutations
- Ensure the adapter is the single entry point for online mode — screens should not call Convex directly

**Files:** `mobile/src/adapters/online-adapter.ts`

### C3: Persist Push Token

**Problem:** The app calls `registerForPushNotifications()` and logs the token to console, but never calls the `savePushToken` Convex mutation. Push notifications will never reach any device.

**Solution:**
- After auth completes and token is obtained, call `savePushToken` mutation
- Handle token refresh (re-register on app foreground)
- Remove console.log-only handling

**Files:** `mobile/App.tsx`

---

## Important Fixes

### I1: Protocol Message Validation

**Problem:** `decodeClientMessage` and `decodeHostMessage` are `JSON.parse(data) as T` — pure type assertions with no runtime validation. Malicious or buggy LAN clients can send arbitrary JSON.

**Solution:**
- Validate `type` field exists and matches a known message variant
- Validate required properties for each message type
- Throw descriptive errors on malformed messages
- Keep it lightweight — manual checks, no external dependency needed

**Files:** `packages/game-engine/src/protocol.ts`

### I2: Fix `mutedPlayers` Type Safety

**Problem:** Three locations in `voice.ts` cast `game as any` to access `mutedPlayers`, defeating type safety.

**Solution:**
- Verify `mutedPlayers` is properly defined in the Convex schema for the `games` table
- If missing, add it; if present, regenerate types
- Remove all 3 `(game as any).mutedPlayers` casts

**Files:** `web/convex/voice.ts`, Convex schema

### I3: Gate LAN Mode as Experimental

**Problem:** `LanHost.start()` is stubbed and the networking layer is unimplemented. LAN mode only works for the host talking to itself.

**Solution:**
- Hide LAN mode behind a feature flag or `__DEV__` check
- Add a visible "Experimental" badge if shown in dev mode
- Document in code comments what's needed to make it production-ready

**Files:** LAN mode entry points in navigation/screens

### I4: Add Mobile Tests

**Problem:** Zero test files under `mobile/src/`. `LocalAdapter` and `LanHost` contain complex game logic that is untested.

**Solution:**
- Add unit tests for `LocalAdapter` — game state management, phase transitions, turn ordering
- Add unit tests for `LanHost` — message handling, authorization checks, game flow
- Both are pure TypeScript with no React dependencies — straightforward to test

**Files:** New test files under `mobile/src/`

### I5: Fix voiceEnabled Logic

**Problem:** `voice.ts:128` condition `if (!room?.voiceEnabled && room?.voiceEnabled !== undefined)` treats `undefined` as voice-enabled, which is fragile.

**Solution:**
- Treat `undefined` as `false` (voice disabled by default), OR
- Explicitly set `voiceEnabled: false` as default in room creation
- Pick one consistent interpretation and apply everywhere

**Files:** `web/convex/voice.ts`

### I6: Fix LanAdapter Reconnection Leaks

**Problem:** `_scheduleReconnect` creates a new WebSocket without cleaning up old event handlers. Old socket handlers still reference the adapter, causing leaks and duplicate connections.

**Solution:**
- Clean up old WebSocket event handlers before creating a new connection
- Clear pending reconnect timers when `disconnect()` is called
- Ensure only one active connection exists at a time

**Files:** `mobile/src/adapters/lan-adapter.ts`

---

## Minor Cleanup

### M1: Type Adapter Subscription Callbacks

**Problem:** `subscribePlayers`, `subscribeChat`, `subscribeVotes`, `subscribeRoom` all use `any` in callback signatures.

**Solution:** Replace `any[]` with proper types from `@mafia/engine` (e.g., `Player[]`, `ChatMessage[]`, `Vote[]`, `Room`).

**Files:** `mobile/src/adapters/types.ts`

### M2: Guard Dev Phase Switcher

**Problem:** Dev phase switcher in `GameScreen.tsx` has no `__DEV__` guard for production exclusion.

**Solution:** Wrap with `if (__DEV__)`. (May be moot after C1 removes the hardcoded data.)

**Files:** `mobile/src/screens/GameScreen.tsx`

### M3: Cap Chat History in LanHost

**Problem:** `this.chatHistory.push(msg)` with no limit — unbounded memory growth in long games.

**Solution:** Add a max length (e.g., 500 messages) and drop oldest when exceeded.

**Files:** `mobile/src/adapters/lan/LanHost.ts`

---

## Execution Order

1. **C1** → C2 → C3 (Critical, in dependency order)
2. **I1** → I2 → I3 → I4 → I5 → I6 (Important, mostly independent)
3. **M1** → M2 → M3 (Minor cleanup)

C1 must come first as it establishes the adapter wiring pattern that C2 builds on. All other tasks are largely independent.
