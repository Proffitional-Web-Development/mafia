# Lobby Polish — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app

## Overview

Fix online mode owner detection by populating `OnlineAdapter._myPlayerId`, and add a kick button to the player list for the room owner.

## Fix 1: Populate myPlayerId in OnlineAdapter

**Problem:** `OnlineAdapter.getMyPlayerId()` always returns null because `_myPlayerId` is never assigned.

**Solution:** During `connect()`, call the `getCurrentUser` Convex query to get the authenticated user's ID. Store it in `_myPlayerId`. This makes `isOwner` detection work correctly in the lobby.

**Files:**
- Modify: `mobile/src/adapters/online-adapter.ts` — call getCurrentUser in connect(), store user ID

**Why getCurrentUser:** The backend's `getRoomState` returns `ownerId` as a Convex user ID. The `getCurrentUser` query returns the current user's `_id`. Comparing these gives correct owner detection. The player list subscription also includes `userId` on each player for matching.

## Fix 2: Add Kick Button to PlayerList

**Problem:** No kick UI exists. The owner has no way to remove players from the lobby.

**Solution:** Add a kick icon (X button) next to each non-owner player in the player list. Only visible when `isOwner` is true. Tapping it calls a `onKick(playerId)` callback passed from RoomLobbyScreen, which calls `adapter.kickPlayer(playerId)`.

**Files:**
- Modify: `mobile/src/components/PlayerList.tsx` — add kick button with onKick prop
- Modify: `mobile/src/screens/RoomLobbyScreen.tsx` — pass onKick callback to PlayerList

## Localization

Add one new key:
- `lobby.kickPlayer` — "Remove" / "إزالة"
