# Mafia — The Party Game

A real-time multiplayer Mafia game with web and mobile clients, powered by Convex.

## Monorepo Structure

```
├── web/                    # Next.js web app
├── mobile/                 # React Native (Expo) mobile app
├── packages/
│   └── game-engine/        # Shared game logic (roles, voting, phases)
├── pnpm-workspace.yaml     # Workspace config
└── docker-compose.prod.yml # Production deployment
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web Frontend | Next.js 16, React 19, Tailwind CSS 4, next-intl (EN/AR) |
| Mobile | React Native 0.83, Expo 55, i18next (EN/AR) |
| Backend | Convex (real-time database, serverless functions) |
| Auth | @convex-dev/auth (password + Google OAuth) |
| Voice Chat | LiveKit (WebRTC) |
| Game Engine | Shared TypeScript package (@mafia/engine) |

## Prerequisites

- Node.js >= 20
- pnpm >= 10
- Convex account (for backend)
- LiveKit account (optional, for voice chat)

## Quick Start

```bash
# Install all dependencies
pnpm install

# Start web app + Convex backend
pnpm dev:web

# Start mobile app (separate terminal)
cd mobile && pnpm start
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev:web` | Start web app + Convex dev server |
| `pnpm build:web` | Build web app for production |
| `pnpm test:engine` | Run game engine tests |
| `pnpm typecheck` | Typecheck all packages |
| `pnpm lint` | Lint all packages |

## Environment Variables

### Web (`web/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `CONVEX_DEPLOYMENT` | Yes | Convex deployment ID |
| `NEXT_PUBLIC_CONVEX_URL` | Yes | Convex cloud URL |
| `LIVEKIT_URL` | For voice | LiveKit server URL |
| `LIVEKIT_API_KEY` | For voice | LiveKit API key |
| `LIVEKIT_API_SECRET` | For voice | LiveKit API secret |

### Mobile (`mobile/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_CONVEX_URL` | Yes | Same Convex cloud URL |

## Game Engine

The `@mafia/engine` package contains pure game logic shared between web and mobile:

- Role distribution (Mafia, Sheikh, Girl, Boy, Citizens)
- Phase machine (discussion → voting → abilities → resolution)
- Voting resolution (public, mafia, runoffs)
- Win condition checks
- Room validation

```bash
# Run engine tests (126 tests)
pnpm test:engine
```

## Deployment

### Web (Docker)

```bash
docker compose -f docker-compose.prod.yml up -d
```

Uses multi-stage Node 20 Alpine build. Serves on port 3000 with health checks.

### Mobile (EAS Build)

```bash
cd mobile
eas build --profile development  # Dev client
eas build --profile preview      # Internal testing (APK)
eas build --profile production   # App store
```

## Localization

Both web and mobile support English and Arabic with full RTL support.

- Web: `next-intl` with locale-prefixed routes (`/en/...`, `/ar/...`)
- Mobile: `i18next` with device locale detection
