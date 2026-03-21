# LAN Networking — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the native TCP socket layer and mDNS discovery for LAN mode so devices on the same Wi-Fi can host and join games.

**Architecture:** Replace stubs in LanHost (TCP server), LanAdapter (TCP client), and discovery.ts (Zeroconf) with real implementations using `react-native-tcp-socket` and `react-native-zeroconf`. Protocol is newline-delimited JSON over raw TCP.

**Tech Stack:** React Native, react-native-tcp-socket, react-native-zeroconf, Expo config plugins

**Spec:** `docs/superpowers/specs/2026-03-21-lan-networking-design.md`

---

## File Structure

### Files to Modify
- `mobile/package.json` — add dependencies
- `mobile/app.json` — add config plugins
- `mobile/src/adapters/lan/LanHost.ts` — implement TCP server in start()/stop()
- `mobile/src/adapters/lan-adapter.ts` — replace WebSocket with TCP client
- `mobile/src/lan/discovery.ts` — implement Zeroconf publishing and discovery

---

## Task 1: Install Dependencies and Config Plugins

**Files:**
- Modify: `mobile/package.json`
- Modify: `mobile/app.json`

- [ ] **Step 1: Install packages**

```bash
cd E:/self/mafia/.worktrees/mobile-app && pnpm add react-native-tcp-socket react-native-zeroconf --filter mobile
```

- [ ] **Step 2: Add config plugins to app.json**

Read `mobile/app.json`. In the `"plugins"` array, check if these need explicit config plugin entries. `react-native-tcp-socket` typically doesn't need one. `react-native-zeroconf` may need one — check its docs. If not needed, skip this step.

- [ ] **Step 3: Commit**

```bash
git add mobile/package.json pnpm-lock.yaml mobile/app.json
git commit -m "chore: add react-native-tcp-socket and react-native-zeroconf dependencies"
```

---

## Task 2: Implement TCP Server in LanHost

**Files:**
- Modify: `mobile/src/adapters/lan/LanHost.ts`

- [ ] **Step 1: Read LanHost.ts fully**

Focus on:
- `start(port?)` method (currently a stub that logs warning)
- `stop()` method (currently empty)
- `_socketSend` callback field — how outgoing messages are sent to clients
- `_onServerReady` callback — called when server is ready
- `_onNewConnection(connId)` — called when a new client connects
- `_onDisconnect(connId)` — called when a client disconnects
- `_onRawMessage(connId, data)` — called with incoming message data

- [ ] **Step 2: Add TCP server imports and state**

At the top of the file, add:
```typescript
import TcpSocket from "react-native-tcp-socket";
import type { TcpSocket as TcpSocketType } from "react-native-tcp-socket";
```

Note: Check the actual import path — it might be `import { createServer } from "react-native-tcp-socket"` or default import. Read `node_modules/react-native-tcp-socket/` to verify.

Add state fields to the class:
```typescript
private _server: ReturnType<typeof TcpSocket.createServer> | null = null;
private _clients: Map<string, TcpSocketType> = new Map();
private _buffers: Map<string, string> = new Map();
private _nextConnId = 0;
```

- [ ] **Step 3: Implement start()**

Replace the stub `start()` method:

```typescript
start(port = 7890): void {
  if (this._server) return;

  this._server = TcpSocket.createServer((socket) => {
    const connId = `conn_${this._nextConnId++}`;
    this._clients.set(connId, socket);
    this._buffers.set(connId, "");

    this._onNewConnection?.(connId);

    socket.on("data", (chunk: Buffer | string) => {
      let buffer = this._buffers.get(connId) ?? "";
      buffer += chunk.toString();
      const lines = buffer.split("\n");
      this._buffers.set(connId, lines.pop()!);
      for (const line of lines) {
        if (line.trim()) {
          this._onRawMessage(connId, line);
        }
      }
    });

    socket.on("close", () => {
      this._clients.delete(connId);
      this._buffers.delete(connId);
      this._onDisconnect?.(connId);
    });

    socket.on("error", (err) => {
      console.warn(`[LanHost] Client ${connId} error:`, err.message);
      this._clients.delete(connId);
      this._buffers.delete(connId);
    });
  });

  this._server.listen({ port, host: "0.0.0.0" }, () => {
    this._onServerReady?.();
  });

  this._server.on("error", (err) => {
    console.error("[LanHost] Server error:", err.message);
  });
}
```

- [ ] **Step 4: Wire _socketSend to write to TCP clients**

Find where `_socketSend` is defined/used. It should send data to a specific client. Implement it to write newline-delimited JSON:

```typescript
// Set this up after server creation or in constructor:
this._socketSend = (connId: string, data: string) => {
  const socket = this._clients.get(connId);
  if (socket) {
    socket.write(data + "\n");
  }
};
```

Check how `_socketSend` is currently declared — it may be a callback field or a method. Follow the existing pattern.

- [ ] **Step 5: Implement stop()**

Replace the stub `stop()` method:

```typescript
stop(): void {
  for (const [, socket] of this._clients) {
    socket.destroy();
  }
  this._clients.clear();
  this._buffers.clear();
  this._server?.close();
  this._server = null;
}
```

- [ ] **Step 6: Verify typecheck**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 7: Commit**

```bash
git add mobile/src/adapters/lan/LanHost.ts
git commit -m "feat: implement TCP server in LanHost using react-native-tcp-socket"
```

---

## Task 3: Replace WebSocket Client with TCP Client

**Files:**
- Modify: `mobile/src/adapters/lan-adapter.ts`

- [ ] **Step 1: Read lan-adapter.ts fully**

Focus on:
- `_connectAsClient(config)` method — currently creates a WebSocket
- `_cleanupSocket()` — cleans up WebSocket
- `_send(msg)` — sends via WebSocket in client mode
- The `socket` field type and how it's used

- [ ] **Step 2: Replace WebSocket with TCP socket**

Import TCP socket:
```typescript
import TcpSocket from "react-native-tcp-socket";
```

Change the socket field type from `WebSocket | null` to the TCP socket type.

- [ ] **Step 3: Rewrite _connectAsClient**

Replace the WebSocket connection with TCP:

```typescript
private _connectAsClient(config: Extract<ModeConfig, { mode: "lan" }>): Promise<void> {
  this._cleanupSocket();
  return new Promise((resolve, reject) => {
    const host = config.hostAddress ?? "localhost";
    const port = config.port ?? 7890;

    const socket = TcpSocket.createConnection({ host, port }, () => {
      this.socket = socket;
      this.isConnected = true;
      this.reconnectAttempt = 0;
      this._resetHostTimeout();
      // Send join message
      socket.write(encodeMessage({ type: "join", displayName: config.displayName }) + "\n");
      resolve();
    });

    let buffer = "";
    socket.on("data", (chunk: Buffer | string) => {
      this._resetHostTimeout();
      buffer += chunk.toString();
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (line.trim()) {
          try {
            const msg = decodeHostMessage(line);
            this._handleHostMessage(msg);
          } catch {
            // ignore malformed
          }
        }
      }
    });

    socket.on("close", () => {
      this.isConnected = false;
      this._scheduleReconnect();
      this._connectionLostHandlers.forEach((h) => h());
    });

    socket.on("error", (err) => {
      if (!this.isConnected) {
        reject(new GameError("TCP_ERROR", "Could not connect to host"));
      }
    });
  });
}
```

- [ ] **Step 4: Update _cleanupSocket for TCP**

```typescript
private _cleanupSocket(): void {
  if (this.socket) {
    this.socket.destroy();
    this.socket = null;
  }
}
```

- [ ] **Step 5: Update _send for TCP client mode**

In the `_send` method, replace `this.socket.send(...)` with:
```typescript
this.socket.write(encodeMessage(msg) + "\n");
```

Check the condition — currently it checks `this.socket.readyState === WebSocket.OPEN`. For TCP, just check `this.socket && !this.socket.destroyed`.

- [ ] **Step 6: Update ModeConfig type if needed**

Check `mobile/src/adapters/types.ts` — the LAN mode config may have `hostAddress` as a WebSocket URL (`ws://...`). Change it to just a host IP string, or parse the IP from the URL. Also add `port` field if not present.

- [ ] **Step 7: Verify typecheck**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 8: Commit**

```bash
git add mobile/src/adapters/lan-adapter.ts mobile/src/adapters/types.ts
git commit -m "feat: replace WebSocket with TCP client in LanAdapter"
```

---

## Task 4: Implement mDNS Discovery

**Files:**
- Modify: `mobile/src/lan/discovery.ts`

- [ ] **Step 1: Read the current discovery.ts stub**

Read `mobile/src/lan/discovery.ts` fully. Understand the function signatures and what callers expect.

- [ ] **Step 2: Replace with Zeroconf implementation**

```typescript
import Zeroconf from "react-native-zeroconf";

const zeroconf = new Zeroconf();

export interface DiscoveredGame {
  name: string;
  host: string;
  port: number;
  roomCode: string;
}

export function publishService(
  roomCode: string,
  port: number = 7890,
): () => void {
  try {
    zeroconf.register("mafia", "tcp", "local.", port, {
      roomCode,
    });
  } catch (err) {
    console.warn("[Discovery] Failed to publish service:", err);
  }

  return () => {
    try {
      zeroconf.unregister("mafia", "tcp", "local.");
    } catch {
      // ignore
    }
  };
}

export function startDiscovery(
  callback: (games: DiscoveredGame[]) => void,
): () => void {
  const games = new Map<string, DiscoveredGame>();

  const handleResolved = (service: any) => {
    if (service.txt?.roomCode) {
      games.set(service.name, {
        name: service.name,
        host: service.host,
        port: service.port,
        roomCode: service.txt.roomCode,
      });
      callback([...games.values()]);
    }
  };

  const handleRemoved = (name: string) => {
    games.delete(name);
    callback([...games.values()]);
  };

  zeroconf.on("resolved", handleResolved);
  zeroconf.on("removed", handleRemoved);

  try {
    zeroconf.scan("mafia", "tcp", "local.");
  } catch (err) {
    console.warn("[Discovery] Failed to start scan:", err);
  }

  return () => {
    zeroconf.removeListener("resolved", handleResolved);
    zeroconf.removeListener("removed", handleRemoved);
    try {
      zeroconf.stop();
    } catch {
      // ignore
    }
  };
}
```

**IMPORTANT:** Check the actual `react-native-zeroconf` API — the method names and signatures may differ. Read `node_modules/react-native-zeroconf/` to verify `register`, `unregister`, `scan`, `stop` exist with these signatures. The service type format may need adjustment (e.g., `_mafia._tcp.` vs `"mafia", "tcp"`).

- [ ] **Step 3: Wire discovery into LanBrowserScreen**

Read `mobile/src/screens/LanBrowserScreen.tsx`. It already has UI for discovered games and a "Host a Game" button. Find where it should call `publishService()` and `startDiscovery()`, and wire them in:

- On "Host a Game" → after `LanHost.start()`, call `publishService(roomCode)`
- On screen mount (when not hosting) → call `startDiscovery(setDiscoveredGames)`
- On unmount → call the cleanup functions

- [ ] **Step 4: Verify typecheck**

```bash
cd mobile && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add mobile/src/lan/discovery.ts mobile/src/screens/LanBrowserScreen.tsx
git commit -m "feat: implement mDNS discovery and publishing via Zeroconf"
```

---

## Task 5: Remove __DEV__ Gate from LAN Mode

**Files:**
- Modify: `mobile/src/screens/HomeScreen.tsx`

- [ ] **Step 1: Remove the __DEV__ guard**

LAN mode is now functional. Remove the `if (__DEV__)` check around LAN navigation in HomeScreen so it's available in production builds.

- [ ] **Step 2: Remove experimental banner from LanBrowserScreen**

Remove the orange "Experimental — LAN networking not yet implemented" banner since it's now implemented.

- [ ] **Step 3: Commit**

```bash
git add mobile/src/screens/HomeScreen.tsx mobile/src/screens/LanBrowserScreen.tsx
git commit -m "feat: enable LAN mode for production builds"
```

---

## Summary

| Task | Description | Depends On |
|------|-------------|------------|
| 1 | Install dependencies + config | — |
| 2 | TCP server in LanHost | Task 1 |
| 3 | TCP client in LanAdapter | Task 1 |
| 4 | mDNS discovery | Task 1 |
| 5 | Remove __DEV__ gate | Tasks 2, 3, 4 |

Tasks 2, 3, 4 are independent of each other (all depend on Task 1).
