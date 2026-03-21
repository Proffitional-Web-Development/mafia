# Mafia — Web App

Next.js web client for the Mafia party game with Convex real-time backend.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, Tailwind CSS 4
- **Backend:** Convex (real-time DB, serverless functions, auth)
- **Auth:** @convex-dev/auth (password + Google OAuth)
- **Voice:** LiveKit (WebRTC)
- **i18n:** next-intl (English + Arabic, RTL support)
- **Error Tracking:** Sentry (optional)

## Getting Started

```bash
# From monorepo root
pnpm install

# Start dev server (Next.js + Convex)
pnpm dev:web
```

Open http://localhost:3000.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js + Convex dev servers |
| `pnpm dev:https` | Start with HTTPS (for OAuth testing) |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | ESLint + Prettier check |
| `pnpm format` | Auto-format with Prettier |
| `pnpm typecheck` | TypeScript check |

## Environment Variables

Copy `.env.local.example` to `.env.local` and fill in:

| Variable | Required | Description |
|----------|----------|-------------|
| `CONVEX_DEPLOYMENT` | Yes | Convex deployment ID (e.g., `dev:team-project`) |
| `NEXT_PUBLIC_CONVEX_URL` | Yes | Convex cloud URL |
| `LIVEKIT_URL` | For voice | LiveKit server URL |
| `LIVEKIT_API_KEY` | For voice | LiveKit API key |
| `LIVEKIT_API_SECRET` | For voice | LiveKit API secret |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional | Sentry error tracking |

## Project Structure

```
web/
├── app/
│   └── [locale]/           # i18n routes (en, ar)
│       ├── auth/            # Sign in / sign up
│       ├── game/            # Game session
│       ├── room/            # Room lobby
│       └── settings/        # User settings
├── components/              # React components
│   ├── game/                # Phase-specific game UI
│   ├── providers/           # Context providers
│   └── ui/                  # Shared UI components
├── convex/                  # Convex backend
│   ├── auth.ts              # Auth configuration
│   ├── rooms.ts             # Room CRUD + joining
│   ├── stateMachine.ts      # Game phase machine
│   ├── publicVoting.ts      # Public voting logic
│   ├── mafiaVoting.ts       # Mafia voting logic
│   ├── abilityPhase.ts      # Sheikh/Girl/Boy abilities
│   ├── chat.ts              # Chat messaging
│   ├── voice.ts             # LiveKit voice chat
│   ├── pushNotifications.ts # Expo push notifications
│   └── schema.ts            # Database schema
├── hooks/                   # Custom React hooks
├── lib/                     # Utilities
├── locales/                 # Translation files (en.json, ar.json)
└── public/
    └── audio/phases/        # Phase transition sound files
```

## Convex Backend

The backend is server-authoritative — clients never set roles, winners, or eliminations.

**Key tables:** users, rooms, games, players, votes, actions, gameEvents, chatMessages

```bash
# Open Convex dashboard
npx convex dashboard
```

## Localization (EN/AR)

Uses `next-intl` with locale-prefixed routes (`/en/...`, `/ar/...`).

**Translation files:** `locales/en.json`, `locales/ar.json`

**Adding strings:**
1. Add key to both `en.json` and `ar.json`
2. Use `useTranslations("namespace")` in components
3. Never hardcode user-facing text

**RTL support:** `useDirection()` hook derives direction from locale. Use logical CSS properties (not left/right).

## Deployment

### Docker

```bash
docker compose -f docker-compose.prod.yml up -d
```

Multi-stage Node 20 Alpine build, serves on port 3000 with health checks at `/api/health`.

### Vercel

Deploy directly via Vercel with the Convex integration.
