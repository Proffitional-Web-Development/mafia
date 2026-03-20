# Plan 4: LAN Mode

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable multiplayer games over local WiFi without internet, using on-device WebSocket server and mDNS discovery.

**Architecture:** Host device runs a WebSocket server + shared game engine in-process. Client devices discover the host via Zeroconf/mDNS and connect via WebSocket. All game logic runs on the host using `@mafia/engine`. Communication uses a JSON message protocol over WebSocket.

**Tech Stack:** react-native-zeroconf, react-native-tcp-socket (for WebSocket server), @mafia/engine, expo-dev-client

**Important:** The `ws` Node.js package does NOT work in React Native. Use `react-native-tcp-socket` to create a TCP server, then implement a minimal WebSocket protocol on top, OR use a React Native-compatible WebSocket server library. The built-in `WebSocket` client API is available in RN but there is no built-in server. An alternative approach is to use `react-native-tcp-socket`'s TCP server with a simple JSON-over-TCP protocol (newline-delimited JSON) instead of WebSocket framing.

**Depends on:** Plan 1 (game engine), Plan 2 (mobile app shell, GameAdapter interface)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md` — LAN Mode section

---

### Task 1: Define LAN Protocol

**Files:**
- Create: `packages/game-engine/src/protocol.ts`
- Create: `packages/game-engine/src/protocol.test.ts`

- [ ] **Step 1: Define message types**

`packages/game-engine/src/protocol.ts`:
```typescript
// Client → Host messages
export type ClientMessage =
  | { type: "join"; displayName: string }
  | { type: "leave" }
  | { type: "castPublicVote"; targetId: string }
  | { type: "skipPublicVote" }
  | { type: "confirmPublicVoting" }
  | { type: "castMafiaVote"; targetId: string }
  | { type: "confirmMafiaVoting" }
  | { type: "useSheikhAbility"; targetId: string }
  | { type: "useGirlAbility"; targetId: string }
  | { type: "confirmAbilityAction" }
  | { type: "boyRevenge"; targetId: string }
  | { type: "startGame" }
  | { type: "skipPhase" }
  | { type: "kickPlayer"; playerId: string }
  | { type: "updateSettings"; settings: Partial<import("./types").RoomSettings> }
  | { type: "sendChat"; channel: "public" | "mafia"; text: string }
  | { type: "sendReaction"; emoji: string };

// Host → Client messages
export type HostMessage =
  | { type: "gameState"; state: import("./types").GameState; players: import("./types").PlayerState[] }
  | { type: "yourRole"; role: import("./types").PlayerRole; mafiaTeammates?: string[] }
  | { type: "playerJoined"; playerId: string; displayName: string }
  | { type: "playerLeft"; playerId: string }
  | { type: "voteUpdate"; votes: import("./types").Vote[] }
  | { type: "abilityResult"; role: string; result?: string }
  | { type: "chatMessage"; channel: string; senderId: string; senderName: string; text: string; timestamp: number }
  | { type: "error"; message: string }
  | { type: "roomInfo"; roomCode: string; settings: import("./types").RoomSettings; players: Array<{ id: string; name: string }> }
  | { type: "kicked" };

export function encodeMessage(msg: ClientMessage | HostMessage): string {
  return JSON.stringify(msg);
}

export function decodeClientMessage(data: string): ClientMessage {
  return JSON.parse(data) as ClientMessage;
}

export function decodeHostMessage(data: string): HostMessage {
  return JSON.parse(data) as HostMessage;
}
```

- [ ] **Step 2: Write basic encode/decode tests**

- [ ] **Step 3: Export and commit**

```bash
git add packages/game-engine/src/protocol.ts packages/game-engine/src/protocol.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): define LAN WebSocket protocol messages"
```

---

### Task 2: LAN Game Host (Server-Side Engine)

**Files:**
- Create: `mobile/src/adapters/lan/LanHost.ts`

- [ ] **Step 1: Implement LanHost**

`mobile/src/adapters/lan/LanHost.ts`:
```typescript
// NOTE: Uses react-native-tcp-socket for TCP server, NOT ws (Node.js only).
// Protocol: newline-delimited JSON over TCP instead of WebSocket framing.
import TcpSocket from "react-native-tcp-socket";
import {
  buildRoleList, shuffleArray, getNextPhase, getDeadlineMs,
  getWinnerFaction, getAliveCounts, shouldSkipAbilityPhase,
  resolvePublicVoting, resolveMafiaVoting, checkGirlProtection,
  isBoyRevengeEligible, isAbilityPhaseComplete, toFaction,
  generateRoomCode, BOY_REVENGE_MS,
  type GameState, type PlayerState, type RoomSettings, type Vote,
  type AbilityAction, type GamePhase,
  decodeClientMessage, encodeMessage, type HostMessage,
} from "@mafia/engine";

interface ConnectedPlayer {
  id: string;
  displayName: string;
  ws: WebSocket;
}

export class LanHost {
  private wss: WebSocketServer | null = null;
  private players: Map<string, ConnectedPlayer> = new Map();
  private gameState: GameState | null = null;
  private playerStates: PlayerState[] = [];
  private votes: Vote[] = [];
  private actions: AbilityAction[] = [];
  private settings: RoomSettings;
  private roomCode: string;
  private ownerId: string;
  private phaseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(settings: RoomSettings, ownerId: string) {
    this.settings = settings;
    this.ownerId = ownerId;
    this.roomCode = generateRoomCode();
  }

  start(port: number = 8765): Promise<void> {
    return new Promise((resolve) => {
      this.wss = new WebSocketServer({ port });
      this.wss.on("listening", () => resolve());
      this.wss.on("connection", (ws) => this.handleConnection(ws));
    });
  }

  stop(): void {
    if (this.phaseTimer) clearTimeout(this.phaseTimer);
    this.wss?.close();
    this.wss = null;
  }

  getRoomCode(): string { return this.roomCode; }

  private handleConnection(ws: WebSocket): void {
    ws.on("message", (data) => {
      const msg = decodeClientMessage(data.toString());
      this.handleClientMessage(ws, msg);
    });
    ws.on("close", () => this.handleDisconnect(ws));
  }

  private handleClientMessage(ws: WebSocket, msg: any): void {
    // Route messages to appropriate handlers based on type
    // Each handler validates state, applies game logic from @mafia/engine,
    // updates local state, and broadcasts updates to all clients
    switch (msg.type) {
      case "join": /* ... */ break;
      case "startGame": /* ... */ break;
      case "castPublicVote": /* ... */ break;
      case "skipPublicVote": /* ... */ break;
      case "confirmPublicVoting": /* ... */ break;
      case "castMafiaVote": /* ... */ break;
      case "useSheikhAbility": /* ... */ break;
      case "useGirlAbility": /* ... */ break;
      case "confirmAbilityAction": /* ... */ break;
      case "boyRevenge": /* ... */ break;
      case "skipPhase": /* ... */ break;
      case "sendChat": /* ... */ break;
      case "sendReaction": /* ... */ break;
      // ... etc
    }
  }

  private broadcast(msg: HostMessage): void {
    const encoded = encodeMessage(msg);
    for (const player of this.players.values()) {
      player.ws.send(encoded);
    }
  }

  private sendTo(playerId: string, msg: HostMessage): void {
    const player = this.players.get(playerId);
    player?.ws.send(encodeMessage(msg));
  }

  private advancePhase(): void {
    if (!this.gameState) return;
    const next = getNextPhase(this.gameState.phase);
    // Check ability skip, win conditions, etc.
    // Set deadline timer
    // Broadcast new state
  }

  private handleDisconnect(ws: WebSocket): void {
    // Find and remove player, broadcast update
  }
}
```

Note: This is the skeleton. Each case in handleClientMessage will call the appropriate `@mafia/engine` functions (same logic as Convex, but operating on local arrays instead of DB).

- [ ] **Step 2: Implement all message handlers**

Implement each handler following the same logic as the Convex mutations, but using in-memory state. The key pattern:
1. Validate (phase, alive, permissions)
2. Apply game logic (from `@mafia/engine`)
3. Update local state
4. Broadcast to clients

- [ ] **Step 3: Commit**

```bash
git add mobile/src/adapters/lan/LanHost.ts
git commit -m "feat(mobile): LAN host with in-process game engine"
```

---

### Task 3: LAN Adapter (Client-Side)

**Files:**
- Create: `mobile/src/adapters/lan-adapter.ts`

- [ ] **Step 1: Implement LanAdapter conforming to GameAdapter interface**

```typescript
import type { GameAdapter, ModeConfig } from "./types";
import { decodeHostMessage, encodeMessage, type ClientMessage, type HostMessage } from "@mafia/engine";

export class LanAdapter implements GameAdapter {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  capabilities = { voice: false, push: false, chat: true, reactions: true };

  async connect(config: Extract<ModeConfig, { mode: "lan" }>): Promise<void> {
    const url = config.host
      ? `ws://localhost:8765`
      : `ws://${config.hostAddress}:8765`;

    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(url);
      this.ws.onopen = () => {
        this.send({ type: "join", displayName: config.displayName });
        resolve();
      };
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => {
        const msg = decodeHostMessage(event.data as string);
        this.dispatch(msg.type, msg);
      };
    });
  }

  async disconnect(): Promise<void> {
    this.send({ type: "leave" });
    this.ws?.close();
    this.ws = null;
  }

  // ... implement all GameAdapter methods by sending ClientMessages

  async castPublicVote(targetId: string): Promise<void> {
    this.send({ type: "castPublicVote", targetId });
  }

  // ... etc for all methods

  subscribeGameState(cb: (state: any) => void): () => void {
    return this.on("gameState", cb);
  }

  private send(msg: ClientMessage): void {
    this.ws?.send(encodeMessage(msg));
  }

  private on(type: string, cb: Function): () => void {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(cb);
    return () => this.listeners.get(type)?.delete(cb);
  }

  private dispatch(type: string, data: any): void {
    this.listeners.get(type)?.forEach((cb) => cb(data));
  }

  onConnectionLost(handler: () => void): void {
    // ws.onclose handler with reconnection attempt
  }

  async reconnect(): Promise<void> {
    // Exponential backoff: 1s, 2s, 4s, max 10s
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add mobile/src/adapters/lan-adapter.ts
git commit -m "feat(mobile): LAN adapter — WebSocket client implementing GameAdapter"
```

---

### Task 4: mDNS Discovery & QR Codes

**Files:**
- Create: `mobile/src/lan/discovery.ts`
- Create: `mobile/src/screens/LanBrowserScreen.tsx`
- Create: `mobile/src/components/QRCode.tsx`

- [ ] **Step 1: Install dependencies**

```bash
cd mobile
pnpm add react-native-zeroconf react-native-qrcode-svg react-native-svg
npx expo install expo-camera
```

- [ ] **Step 2: Create discovery module**

`mobile/src/lan/discovery.ts`:
```typescript
import Zeroconf from "react-native-zeroconf";

const SERVICE_TYPE = "_mafia._tcp.";

interface DiscoveredHost {
  name: string;
  ip: string;
  port: number;
  roomCode: string;
}

const zeroconf = new Zeroconf();

export function startDiscovery(onFound: (host: DiscoveredHost) => void, onLost: (name: string) => void): void {
  zeroconf.on("resolved", (service) => {
    onFound({
      name: service.name,
      ip: service.addresses[0],
      port: service.port,
      roomCode: service.txt?.roomCode ?? "",
    });
  });
  zeroconf.on("removed", (name) => onLost(name));
  zeroconf.scan(SERVICE_TYPE, "local.");
}

export function stopDiscovery(): void {
  zeroconf.stop();
  zeroconf.removeAllListeners();
}

export function publishService(name: string, port: number, roomCode: string): void {
  // Register mDNS service so other devices can find this host
  // Note: Zeroconf publishing may require native module
}
```

- [ ] **Step 3: Create LanBrowserScreen**

`mobile/src/screens/LanBrowserScreen.tsx`:
- Shows discovered LAN hosts as cards
- Each card: host name, room code, player count
- Tap to join
- QR scanner option (expo-camera)
- "Host a Game" button at bottom

When hosting:
- Shows room code + QR code (encodes `mafia://lan/{ip}/{roomCode}`)
- Player count as they join
- Start game button

- [ ] **Step 4: Create QRCode component**

`mobile/src/components/QRCode.tsx`:
```typescript
import QRCode from "react-native-qrcode-svg";
import { View, StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

interface Props {
  value: string;
  size?: number;
}

export function QRCodeView({ value, size = 200 }: Props) {
  return (
    <View style={styles.container}>
      <QRCode value={value} size={size} backgroundColor={colors.surface} color={colors.textPrimary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, borderRadius: 12, backgroundColor: colors.surface, alignItems: "center" },
});
```

- [ ] **Step 5: Register screen in navigator, commit**

```bash
git add mobile/src/lan/ mobile/src/screens/LanBrowserScreen.tsx mobile/src/components/QRCode.tsx mobile/src/navigation/
git commit -m "feat(mobile): LAN discovery via mDNS, QR code join, browser screen"
```

---

### Task 5: Integration — Wire LAN Mode End-to-End

- [ ] **Step 1: Connect LanBrowserScreen to LanHost and LanAdapter**

When "Host a Game" is pressed:
1. Create `LanHost` instance with settings
2. Start WebSocket server
3. Publish mDNS service
4. Navigate to RoomLobbyScreen with `mode: "lan"`

When a discovered host is tapped:
1. Create `LanAdapter` instance
2. Connect to host WebSocket
3. Navigate to RoomLobbyScreen with `mode: "lan"`

- [ ] **Step 2: Wire RoomLobbyScreen and GameScreen to use adapter**

The screens should consume `GameAdapter` interface, not Convex directly. Create a `useAdapter()` context hook that returns the active adapter based on mode.

- [ ] **Step 3: Test with two devices on same WiFi**

1. Device A hosts
2. Device B discovers via mDNS
3. Device B joins
4. Play a full game

- [ ] **Step 4: Commit**

```bash
git add mobile/src/
git commit -m "feat(mobile): LAN mode end-to-end — host, discover, join, play"
```

---

### Task 6: LAN Reconnection & Host Sleep Handling

- [ ] **Step 1: Implement client reconnection**

In LanAdapter, on WebSocket close:
- Show "Reconnecting..." overlay
- Exponential backoff: 1s, 2s, 4s, max 10s
- After 60s, show "Host disconnected — game abandoned"

- [ ] **Step 2: Implement host state preservation**

When host app is backgrounded:
- Game state persists in memory (React state)
- On foreground: WebSocket server restarts, clients reconnect
- Send full state snapshot to reconnecting clients

- [ ] **Step 3: Commit**

```bash
git add mobile/src/adapters/lan-adapter.ts mobile/src/adapters/lan/LanHost.ts
git commit -m "feat(mobile): LAN reconnection with exponential backoff"
```
