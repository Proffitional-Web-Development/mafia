# Mafia — Mobile App

React Native (Expo) mobile client for the Mafia party game.

## Tech Stack

- **Framework:** React Native 0.83, Expo 55
- **Navigation:** React Navigation (native stack)
- **Backend:** Convex (shared with web app)
- **Auth:** @convex-dev/auth (password, auto sign-in/sign-up)
- **Voice:** LiveKit (@livekit/react-native)
- **LAN:** TCP sockets (react-native-tcp-socket) + mDNS (react-native-zeroconf)
- **i18n:** i18next + react-i18next (English + Arabic)
- **Testing:** Vitest (70 tests)

## Getting Started

```bash
# From monorepo root
pnpm install

# Create .env file
cp mobile/.env.example mobile/.env
# Edit mobile/.env and set EXPO_PUBLIC_CONVEX_URL

# Start Expo dev server
cd mobile && pnpm start
```

**Note:** Voice chat, LAN networking, and QR scanning require a custom dev build (not Expo Go):

```bash
eas build --profile development
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm start` | Start Expo dev server |
| `pnpm android` | Start on Android |
| `pnpm ios` | Start on iOS |
| `pnpm test` | Run tests (Vitest) |
| `pnpm test:watch` | Run tests in watch mode |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_CONVEX_URL` | Yes | Convex cloud URL (same as web app's `NEXT_PUBLIC_CONVEX_URL`) |

## Project Structure

```
mobile/
├── App.tsx                     # Root component (providers, navigation)
├── app.json                    # Expo config (icons, splash, plugins)
├── eas.json                    # EAS Build profiles
├── assets/                     # App icon, splash screen
└── src/
    ├── screens/                # App screens
    │   ├── AuthScreen.tsx      # Sign in / sign up
    │   ├── HomeScreen.tsx      # Create / join game
    │   ├── JoinRoomScreen.tsx  # Enter room code
    │   ├── RoomLobbyScreen.tsx # Lobby (live players, settings)
    │   ├── GameScreen.tsx      # Main game (phases, voting, chat)
    │   ├── LocalSetupScreen.tsx # Pass-the-phone setup
    │   ├── LanBrowserScreen.tsx # LAN host/join/discovery
    │   └── SettingsScreen.tsx  # Profile, language, audio
    ├── adapters/               # Game mode adapters
    │   ├── types.ts            # GameAdapter interface
    │   ├── online-adapter.ts   # Convex-backed online mode
    │   ├── lan-adapter.ts      # TCP client for LAN mode
    │   ├── local-adapter.ts    # In-memory pass-the-phone mode
    │   └── lan/
    │       └── LanHost.ts      # TCP server for LAN hosting
    ├── providers/
    │   ├── AdapterManager.tsx  # Adapter lifecycle (create/destroy)
    │   ├── AdapterProvider.tsx # Adapter context for screens
    │   └── ConvexProvider.tsx  # Convex client
    ├── voice/
    │   └── VoiceProvider.tsx   # LiveKit voice chat context
    ├── audio/
    │   ├── phase-audio.ts      # Phase sound cue playback
    │   └── usePhaseSounds.ts   # Hook for phase transition sounds
    ├── lan/
    │   └── discovery.ts        # mDNS service publishing/discovery
    ├── components/             # Reusable UI components
    │   └── game/               # Phase-specific game components
    ├── navigation/             # React Navigation setup
    ├── hooks/                  # Custom hooks
    ├── i18n/                   # Localization (en.json, ar.json)
    └── theme.ts                # Colors, spacing, typography
```

## Game Modes

### Online
Connect to the Convex backend. Create/join rooms, real-time game state, voice chat via LiveKit.

### LAN
Host a TCP server on port 7890. Other devices on the same Wi-Fi discover via mDNS or join manually by IP. QR code display/scanning for easy room sharing. No internet required.

### Local (Pass-the-Phone)
Single device, multiple players. Pass the phone for private role reveals, voting, and ability actions. Fully offline.

## Architecture

All three modes implement the same `GameAdapter` interface. Screens consume adapters via `useAdapter()` context hook — they don't know which mode is active.

```
Screen → useAdapter() → GameAdapter interface
                              ├── OnlineAdapter (Convex)
                              ├── LanAdapter (TCP sockets)
                              └── LocalAdapter (in-memory)
```

The `AdapterManager` provider handles adapter lifecycle — screens call `setAdapter(new OnlineAdapter(...))` before navigating to game screens.

## Testing

```bash
# Run all mobile tests (70 tests)
pnpm test

# Run engine tests (126 tests, from monorepo root)
pnpm test:engine
```

Tests cover LocalAdapter (game flow, subscriptions, voting) and LanHost (room management, message handling, authorization).

## Building

```bash
# Development client (for testing native modules)
eas build --profile development

# Preview APK (internal testing)
eas build --profile preview

# Production (app store submission)
eas build --profile production
```

## Localization

Supports English and Arabic with device locale auto-detection.

**Translation files:** `src/i18n/en.json`, `src/i18n/ar.json`

**Adding strings:**
1. Add key to both JSON files
2. Use `const { t } = useTranslation()` in components
3. Use `t("section.key")` or `t("section.key", { param })` for interpolation
