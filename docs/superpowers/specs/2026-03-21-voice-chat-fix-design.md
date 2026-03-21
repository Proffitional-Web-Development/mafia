# Voice Chat Fix — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app

## Overview

Fix VoiceProvider TypeScript errors, replace the stub LiveKit room with the real `@livekit/react-native` SDK, and wire real WebRTC voice chat for the mobile app.

## Dependencies to Add

- `@livekit/react-native` — LiveKit client SDK for React Native
- `@livekit/react-native-webrtc` — WebRTC polyfill required by LiveKit on React Native

## Files

- **Modify:** `mobile/package.json` — add LiveKit dependencies
- **Modify:** `mobile/src/voice/VoiceProvider.tsx` — remove StubRoom, use real Room from LiveKit SDK, fix TypeScript errors
- **No changes:** `VoiceBar.tsx`, `VoiceModerationControls.tsx` (consume VoiceState context — interface stays the same)
- **No changes:** `web/convex/voice.ts`, `web/convex/lib/livekit.ts` (backend fully implemented)

## VoiceProvider Changes

### Remove
- `StubRoom` class and all stub types (lines ~45-77)
- Type assertions / `as any` casts that caused the TS errors

### Add
- Import `Room`, `RoomEvent`, `Track` from `@livekit/react-native`
- Import `registerGlobals` from `@livekit/react-native-webrtc` (must be called before Room usage)
- Create real `Room` instance in `useRef`
- Properly typed event handlers for `RoomEvent.ActiveSpeakersChanged` and `RoomEvent.Disconnected`

### Connect Flow
1. Call `getVoiceToken` Convex action with `{ gameId, roomId }`
2. Get back `{ token, url }` (LiveKit server URL + access token)
3. Call `room.connect(url, token)` on the real Room instance
4. Enable local audio track: `room.localParticipant.setMicrophoneEnabled(!isMuted)`

### toggleMute
- Call `room.localParticipant.setMicrophoneEnabled(enabled)` on the real Room
- Update `isMuted` state

### disconnect
- Call `room.disconnect()`
- Reset state

### Event Handlers
- `RoomEvent.ActiveSpeakersChanged` → update `activeSpeakers` from participant identities
- `RoomEvent.Disconnected` → reset connection state

## VoiceState Interface (Unchanged)

```typescript
interface VoiceState {
  isConnected: boolean;
  isMuted: boolean;
  activeSpeakers: string[];
  toggleMute(): void;
  connect(gameId: string): Promise<void>;
  disconnect(): void;
}
```

No downstream components need changes since this interface is preserved.

## WebRTC Registration

`@livekit/react-native-webrtc` requires calling `registerGlobals()` once at app startup (before any Room creation). This should be called in `VoiceProvider.tsx` at module level or in `App.tsx`.

## Error Handling

- Token fetch failure → log warning, set `isConnected = false`
- Room connect failure → log warning, set `isConnected = false`
- Network disconnection → `RoomEvent.Disconnected` handler resets state
