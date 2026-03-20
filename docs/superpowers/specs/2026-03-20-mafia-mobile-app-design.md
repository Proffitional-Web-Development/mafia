# Mafia Mobile App — Design Spec

## Overview

A React Native mobile application for the existing Mafia web game. Shares the same Convex backend for online play, enabling cross-platform games with web users. Adds live voice chat (LiveKit) for online mode, LAN multiplayer for same-network play, and a single-device local mode for in-person games.

## Goals

- Native mobile experience (iOS + Android) via Expo + React Native
- Live voice chat with owner moderation controls (online mode)
- Three game modes: Online, LAN, Local (pass-the-phone)
- Shared game logic across all modes via adapter pattern
- Core gameplay feature parity (no theme customization, coordinator mode, or event history in v1)
- Stack-based immersive navigation
- Push notifications for game events

## Non-Goals (v1)

- Theme color customization
- Coordinator/spectator mode
- Game event history timeline
- Offline caching of past games
- Voice chat in LAN/Local modes

---

## Architecture

### Three-Layer Design

```
┌─────────────────────────────────────────────┐
│            React Native App                  │
│  (Expo, React Navigation stack-based)        │
├─────────────────────────────────────────────┤
│           Game Engine Layer                   │
│  ┌───────────┐  ┌───────────┐  ┌──────────┐│
│  │  Online    │  │  LAN      │  │  Local   ││
│  │  Adapter   │  │  Adapter  │  │  Adapter ││
│  │ (Convex)   │  │ (WebSocket│  │ (In-mem) ││
│  │            │  │  server)  │  │          ││
│  └─────┬─────┘  └─────┬─────┘  └────┬─────┘│
│        └───────────┬───┘─────────────┘      │
│              GameAdapter Interface            │
├─────────────────────────────────────────────┤
│           Shared Game Logic                  │
│  (State machine, roles, validation,          │
│   win conditions — ported from Convex)       │
└─────────────────────────────────────────────┘
```

### GameAdapter Interface

A unified interface that all three mode adapters implement. The UI layer consumes only this interface.

```typescript
interface GameAdapter {
  // Connection
  connect(config: ModeConfig): Promise<void>;
  disconnect(): Promise<void>;

  // Room
  createRoom(settings: RoomSettings): Promise<string>; // returns room code
  joinRoom(code: string, password?: string): Promise<void>;
  leaveRoom(): Promise<void>;
  updateSettings(settings: Partial<RoomSettings>): Promise<void>;

  // Game flow
  startGame(): Promise<void>;
  skipPhase(): Promise<void>;

  // Actions
  castVote(targetPlayerId: string): Promise<void>;
  confirmVote(): Promise<void>;
  useAbility(targetPlayerId: string): Promise<void>;
  sendChat(message: ChatMessage): Promise<void>;
  sendReaction(emoji: string): Promise<void>;

  // Subscriptions (reactive)
  subscribeGameState(): Observable<GameState>;
  subscribeChat(): Observable<ChatMessage[]>;
  subscribePlayers(): Observable<Player[]>;
  subscribeVotes(): Observable<Vote[]>;

  // Mode-specific capabilities
  capabilities: {
    voice: boolean;
    push: boolean;
    chat: boolean;
    reactions: boolean;
  };
}
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo (managed workflow) |
| Navigation | React Navigation (stack) |
| Online backend | Convex React Native SDK |
| Voice chat | LiveKit React Native SDK (`@livekit/react-native`) |
| Audio | Expo AV |
| Notifications | expo-notifications + Convex actions for FCM/APNs |
| LAN discovery | react-native-zeroconf (mDNS) |
| LAN networking | On-device WebSocket server (ws) |
| Local state | In-memory game engine with React state |
| i18n | react-native-intl (or i18next) with existing EN/AR translations |
| Storage | expo-secure-store (auth tokens), AsyncStorage (preferences) |

---

## Game Modes

### Online Mode

- Connects to existing Convex backend — same mutations, queries, real-time subscriptions
- Cross-platform play with web users in the same rooms
- LiveKit voice chat with:
  - Server-controlled phase-based muting (auto)
  - Owner moderation: toggle voice on/off, mute individual, mute all, unmute all
  - Server-side enforcement via LiveKit participant permissions
- Push notifications for game lifecycle events
- Full chat with emoji reactions and voice clips

### LAN Mode

- Host device runs a lightweight WebSocket server + shared game engine in-process
- Other devices discover host via mDNS/Zeroconf
- Join screen shows discovered hosts with room name + QR code option
- Game logic identical to online (shared state machine code)
- No internet required — any shared WiFi or phone hotspot
- Chat/messaging works over WebSocket
- Voice chat disabled (players talk face-to-face)
- Host device = owner with all coordinator controls

### Local Mode (Pass-the-Phone)

- Single device runs game engine in-memory
- Game setup: owner configures settings, sets player count and names
- Role reveal: "Pass phone to [Player Name]" → player taps to peek at role → taps to hide → passes back
- Phase management: owner device controls phase progression
- Voting: pass phone to each player to cast vote privately, or owner reads options aloud
- "Private peek" screen with large tap-to-reveal/hide for role secrecy
- Minimal UI focused on phase flow and secrecy

---

## Voice Chat System (Online Mode)

### Architecture

```
Mobile App ←→ LiveKit Server (self-hosted or cloud) ←→ Mobile App
                    ↑
              Convex Actions
         (token generation, room
          management, permissions)
```

### Flow

1. Player joins online game → Convex action generates LiveKit token with initial permissions
2. App connects to LiveKit room automatically
3. Phase changes trigger Convex scheduled function → LiveKit API updates participant permissions:
   - **Discussion phase**: all alive players unmuted
   - **Public voting phase**: all muted (or configurable)
   - **Ability phase**: all muted
   - **Mafia voting phase**: only mafia unmuted
   - **Resolution/end check**: all muted
4. Eliminated players permanently muted but can still listen

### Owner Moderation Controls

- **Voice toggle**: enable/disable voice for entire room (LiveKit room metadata)
- **Mute player**: set individual participant's `canPublish: false` via LiveKit API
- **Mute all**: batch-set all participants to `canPublish: false`, store previous states
- **Unmute all**: restore previous mute states
- All enforcement is server-side (Convex action → LiveKit Server API)
- Client shows visual feedback: "Muted by host" indicator, disabled mic button

### UI

- Bottom voice bar during game: self-mute toggle, speaker toggle, active speaker indicators
- Avatar glow effect when player is speaking (audio level detection)
- Owner sees mute icon overlay on each player avatar (tap to toggle)
- "Voice Chat Off" banner when owner disables voice globally

---

## Navigation & Screens

### Flow

```
Splash → Auth (login/signup) → Home → Room Lobby → Game (fullscreen)
                                 ↓
                           Mode Selection
                         (Online / LAN / Local)
```

### Screens

**Splash**: Logo + auto-auth check

**Auth**: Login/signup matching web flow (email/password, Google OAuth). Shared Convex auth.

**Home**:
- "Create Game" → mode picker (Online / LAN / Local) → room settings
- "Join Game" → tab: Enter Code (online) | Scan QR | LAN Discovery list
- "Browse Rooms" → public online rooms list
- Profile icon (top-right) → settings sheet

**Room Lobby**:
- Player list with avatars
- Room settings (owner-editable)
- "Start Game" button (owner only)
- LAN: shows room code + QR code for others to join
- Online: share room code / invite link

**Game (fullscreen immersive)**:
- Player circle/grid (center)
- Phase indicator + timer (top)
- Chat drawer (swipe from right edge)
- Voice bar (bottom, online only)
- Phase-specific overlays:
  - Card distribution: flip card animation
  - Discussion: timer + voice indicators
  - Voting: player grid with vote counts, tap to vote
  - Ability: target selection for Sheikh/Girl
  - Mafia voting: mafia-only target selection
  - Resolution: elimination announcement
  - Game over: role reveal, stats, play again

**Local Mode — Private Peek**:
- Full-screen "Pass to [Player Name]"
- Tap-to-reveal role card (centered, large)
- Tap again to hide
- "Done" button → pass prompt for next player

**Settings**:
- Display name, avatar
- Language (EN/AR)
- Notification preferences
- Audio preferences
- Sign out

---

## Push Notifications

Triggered by Convex actions via FCM (Android) and APNs (iOS).

| Event | Message |
|-------|---------|
| Invited to room | "[Player] invited you to a game" |
| Game starting | "Game starting in room [code]!" |
| Phase change | "Discussion phase — join the conversation" |
| Voting time | "It's voting time!" |
| Your turn (ability) | "Use your ability now" |
| Game ended | "Game over! [faction] wins" |

Players can toggle notification categories in settings.

---

## Shared Game Logic

Port the core game logic from Convex server functions into a shared TypeScript module:

- **State machine**: Phase transitions, timer logic, phase order
- **Role distribution**: Shuffle algorithm, mafia count rules, role assignment
- **Vote resolution**: Tally, tie-breaking (runoff for public, random for mafia)
- **Ability resolution**: Sheikh investigation, Girl protection, Boy revenge
- **Win condition**: Check after every elimination
- **Validation**: Alive check, phase check, target validity

This module is used by:
- **LAN adapter**: Host device runs it directly
- **Local adapter**: Single device runs it in-memory
- **Online adapter**: Does NOT use it (Convex runs authoritative logic server-side)

The shared module must produce identical outcomes to the Convex functions. Keep them in sync via shared test suites.

---

## Chat & Messaging

Works across all modes (online via Convex, LAN/Local via adapter):

- **Public channel**: All players
- **Mafia channel**: Mafia-only (online and LAN)
- **Predefined templates**: Same as web
- **Emoji reactions**: During voting phase
- **Voice clips**: Same 6 Arabic clips as web (online and LAN only)
- **Anonymous mafia messages**: "MAFIA" alias in public chat (online and LAN)

Local mode: simplified — owner can read phase results aloud, no real-time chat needed.

---

## i18n & RTL

- Reuse existing EN/AR translation keys from web (`locales/messages/en.json`, `ar.json`)
- React Native RTL support via `I18nManager.forceRTL()`
- Layout mirrors automatically with RTL
- Add mobile-specific keys (voice UI, LAN discovery, local mode prompts)

---

## Project Structure

```
mafia-mobile/
├── app.json                    # Expo config
├── package.json
├── src/
│   ├── app/                    # Screen components
│   │   ├── splash.tsx
│   │   ├── auth.tsx
│   │   ├── home.tsx
│   │   ├── room-lobby.tsx
│   │   ├── game.tsx
│   │   ├── settings.tsx
│   │   └── local-peek.tsx
│   ├── components/             # Reusable UI
│   │   ├── player-avatar.tsx
│   │   ├── phase-timer.tsx
│   │   ├── vote-grid.tsx
│   │   ├── chat-drawer.tsx
│   │   ├── voice-bar.tsx
│   │   ├── role-card.tsx
│   │   └── ...
│   ├── adapters/               # Game mode adapters
│   │   ├── types.ts            # GameAdapter interface
│   │   ├── online-adapter.ts   # Convex
│   │   ├── lan-adapter.ts      # WebSocket
│   │   └── local-adapter.ts    # In-memory
│   ├── engine/                 # Shared game logic
│   │   ├── state-machine.ts
│   │   ├── roles.ts
│   │   ├── voting.ts
│   │   ├── abilities.ts
│   │   └── win-conditions.ts
│   ├── voice/                  # LiveKit integration
│   │   ├── voice-provider.tsx
│   │   ├── voice-controls.tsx
│   │   └── moderation.ts
│   ├── notifications/          # Push notification handling
│   ├── i18n/                   # Translations + RTL
│   ├── hooks/                  # Custom hooks
│   ├── providers/              # Context providers
│   └── lib/                    # Utilities
├── assets/                     # Images, audio, fonts
└── convex/                     # Symlink or shared ref to web/convex
```

---

## Monorepo Consideration

The mobile app should live alongside the web app. Recommended structure:

```
mafia/
├── web/                        # Existing Next.js app
├── mobile/                     # New React Native app
├── packages/
│   └── game-engine/            # Shared game logic (extracted)
└── convex/                     # Shared Convex backend (moved up or referenced)
```

Extract the shared game logic into `packages/game-engine/` so both web (for potential future use) and mobile consume it. Convex functions can also import from it for consistency.

---

## v1 Scope Summary

**Included:**
- Online mode with Convex (cross-play with web)
- LAN mode with WebSocket + mDNS
- Local mode (pass-the-phone)
- Live voice chat with phase-based auto-muting (online)
- Owner voice moderation (toggle, mute individual, mute all)
- All game phases and roles (Mafia, Citizen, Sheikh, Girl, Boy)
- Chat (public + mafia channels, templates, reactions, voice clips)
- Push notifications
- EN/AR with RTL
- iOS + Android

**Excluded (v2+):**
- Theme color customization
- Coordinator/spectator mode
- Game event history timeline
- Custom mafia count UI
- Round summary modal
- Phase audio cues
- Advanced settings (per-phase durations)
