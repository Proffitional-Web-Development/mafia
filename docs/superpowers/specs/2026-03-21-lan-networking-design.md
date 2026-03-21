# LAN Networking — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app

## Overview

Implement the native networking layer for LAN mode: TCP server in LanHost, TCP client in LanAdapter, and mDNS discovery via Zeroconf. All game logic, protocol, and adapter code already exist — only the socket layer is stubbed.

## Dependencies to Add

- `react-native-tcp-socket` — TCP server and client for React Native
- `react-native-zeroconf` — mDNS service discovery and publishing

## Protocol

Newline-delimited JSON over raw TCP. Each message is a JSON object followed by `\n`. This avoids WebSocket framing complexity over raw TCP.

- Host sends: `JSON.stringify(hostMessage) + "\n"`
- Client sends: `JSON.stringify(clientMessage) + "\n"`
- Receiver buffers incoming data, splits on `\n`, parses each line as JSON

## Files

### Modify
- `mobile/package.json` — add dependencies
- `mobile/app.json` — add config plugins
- `mobile/src/adapters/lan/LanHost.ts` — replace `start()`/`stop()` stubs with real TCP server
- `mobile/src/adapters/lan-adapter.ts` — replace WebSocket `_connectAsClient` with TCP client
- `mobile/src/lan/discovery.ts` — replace stubs with real Zeroconf calls

## 1. TCP Server (LanHost)

### start(port)
- Create TCP server via `TcpSocket.createServer()`
- Listen on `port` (default 7890)
- On client connection:
  - Assign unique connection ID
  - Set up data buffering (accumulate chunks, split on `\n`)
  - Each complete line → `this._onRawMessage(connId, line)`
  - On close → `this._onDisconnect(connId)`
- Call `this._onServerReady()` when listening

### _socketSend(connId, data)
- Look up the socket by connection ID
- Write `data + "\n"` to the socket

### stop()
- Close all client sockets
- Close the server
- Clear connection map

## 2. TCP Client (LanAdapter)

### _connectAsClient(config)
- Replace WebSocket creation with `TcpSocket.createConnection({ host, port })`
- Same data buffering as server (accumulate chunks, split on `\n`)
- Each complete line → `decodeHostMessage(line)` → `_handleHostMessage(msg)`
- On connect → send join message
- On close → trigger reconnection logic (existing `_scheduleReconnect`)
- `_cleanupSocket()` updated to close TCP socket instead of WebSocket

### _send(msg)
- For client mode: write `encodeMessage(msg) + "\n"` to TCP socket
- For host mode (in-process): unchanged, still calls `host._onRawMessage` directly

## 3. mDNS Discovery

### publishService(roomCode, port)
- Use `Zeroconf.register()` to advertise service type `_mafia._tcp.` on local domain
- Include room code in TXT record: `{ roomCode }`
- Port: the TCP server port (default 7890)
- Return unregister function

### startDiscovery(callback)
- Use `Zeroconf.scan()` for service type `_mafia._tcp.`
- On each resolved service → extract host IP, port, room code from TXT
- Call `callback(services)` with updated list
- Return stop function that calls `Zeroconf.stop()`

## 4. LanBrowserScreen Integration

The screen already has UI for discovery results and manual IP entry. Wire:
- On "Host a Game" → `publishService()` after `LanHost.start()`
- Discovery results populate the "Nearby Games" list (already rendered)
- On join → connect to discovered host IP:port

## Error Handling

- TCP server bind failure → log error, don't call `_onServerReady()`
- Client connection timeout → existing reconnection logic handles this
- Zeroconf unavailable → catch and show discovery hint (already in UI)
- Malformed messages → existing `decodeClientMessage`/`decodeHostMessage` validation catches these

## Buffering Strategy

Both server and client need the same buffer logic:

```
let buffer = "";
socket.on("data", (chunk) => {
  buffer += chunk.toString();
  const lines = buffer.split("\n");
  buffer = lines.pop()!; // last element is incomplete
  for (const line of lines) {
    if (line.trim()) handleMessage(line);
  }
});
```
