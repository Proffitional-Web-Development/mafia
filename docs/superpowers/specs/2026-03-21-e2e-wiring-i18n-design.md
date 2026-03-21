# End-to-End Flow Wiring & Full Localization — Design Spec

**Date:** 2026-03-21
**Branch:** feature/mobile-app
**Depends on:** Code review fixes (completed 2026-03-21)

## Overview

Wire the AdapterProvider into the app tree so screens can access game adapters, fix all screens (Home, JoinRoom, RoomLobby, LocalSetup) to use adapter methods instead of hardcoded data, and localize all hardcoded English strings across all screens in both EN and AR.

---

## 1. AdapterProvider Wiring

### AdapterManager

A new `AdapterManager` component wraps the navigator inside `App.tsx`. It:
- Stores the active `GameAdapter` instance in state
- Exposes `setAdapter(adapter)` and `clearAdapter()` via a new `AdapterManagerContext`
- Wraps children with the existing `AdapterProvider` when an adapter is active
- On `clearAdapter()`, calls `adapter.disconnect()` and resets state

### Context Split

- `useAdapterManager()` — used by screens that create/destroy adapters (Home, JoinRoom, LocalSetup). Returns `{ setAdapter, clearAdapter, hasAdapter }`.
- `useAdapter()` — existing read-only hook used by GameScreen and game components. Throws if no adapter.

### Provider Nesting in App.tsx

```
GestureHandlerRootView
├── ConvexProvider
│   ├── PushTokenRegistrar
│   ├── VoiceProvider
│   │   ├── AdapterManager        ← NEW
│   │   │   ├── StatusBar
│   │   │   └── RootNavigator
```

---

## 2. Screen Fixes

### Adapter Lifecycle (all modes)

All adapters follow the same lifecycle: `new Adapter(deps)` → `setAdapter(adapter)` → `adapter.connect(config)` → use adapter → `adapter.disconnect()` → `clearAdapter()`.

- `OnlineAdapter(convex)` — `connect()` is a no-op (Convex manages its own connection), but must be called for consistency
- `LanAdapter` — `connect({ mode: "lan", host: true/false, displayName })` establishes WebSocket or in-process host
- `LocalAdapter` — `connect({ mode: "local", playerNames })` initializes player states

### HomeScreen

- On "Create Game" (online mode): `new OnlineAdapter(convex)` → `setAdapter()` → `adapter.connect({ mode: "online" })` → `adapter.createRoom()` → navigate to RoomLobby with real `roomId`
- On "Create Game" (LAN mode): navigate to LanBrowser (adapter created there)
- On "Create Game" (local mode): navigate to LocalSetup (adapter created there)
- Remove hardcoded "DEMO01" roomId

### JoinRoomScreen

- On submit: `new OnlineAdapter(convex)` → `setAdapter()` → `adapter.connect({ mode: "online" })` → `adapter.joinRoom(code)` → navigate to RoomLobby with real `roomId`
- Replace `PLACEHOLDER_ROOMS` — hide browse section with a `t("join.comingSoon")` message
- Error handling:
  - Client-side: validate code is 6 alphanumeric chars before calling adapter → show `t("join.invalidCode")` toast
  - Server rejection (room not found, full, expired): catch adapter error → show `t("join.roomNotFound")` or `t("join.roomFull")` toast
  - Network error: catch → show `t("common.networkError")` toast

### RoomLobbyScreen

- Subscribe to `adapter.subscribeRoom(roomId, callback)` for live room state (code, settings, owner)
- Subscribe to `adapter.subscribePlayers(gameId, callback)` for live player list
- Remove `PLACEHOLDER_PLAYERS` and all hardcoded room state
- Wire buttons:
  - Start Game → `adapter.startGame()` → navigate to Game with real `gameId`
  - Leave Room → `adapter.leaveRoom()` → `clearAdapter()` → navigate Home
  - Update Setting → `adapter.updateSettings(settings)`
  - Kick Player → `adapter.kickPlayer(playerId)`
- Copy room code to clipboard (already works, just remove hardcoded data)

### LocalSetupScreen

- Fix navigation: use `"Game"` route instead of `"LocalGame"` (which doesn't exist in `RootStackParamList`)
- All logic happens in LocalSetupScreen's "Start Game" button handler:
  1. `new LocalAdapter()` → `setAdapter(adapter)`
  2. `adapter.connect({ mode: "local", playerNames })`
  3. `adapter.startGame()`
  4. `navigation.navigate("Game", { gameId: "local", mode: "local" })`

### Navigation Types

- No changes needed to `RootStackParamList` — all routes already exist (`Game`, `RoomLobby`, etc.)
- Remove any references to non-existent `"LocalGame"` route

---

## 3. Localization

### Screens to Localize

**AuthScreen:**
- `auth.title` → "MAFIA" / "مافيا"
- `auth.subtitle` → "Sign in to play" / "سجّل دخولك للعب"
- `auth.username` → "Username" / "اسم المستخدم"
- `auth.password` → "Password" / "كلمة المرور"
- `auth.signIn` → "Sign In" / "تسجيل الدخول"
- `auth.usernameRequired` → "Username and password are required." / "اسم المستخدم وكلمة المرور مطلوبان."
- `auth.error` → "Auth not yet wired." / "التوثيق غير مفعّل بعد."

**HomeScreen:**
- `home.title` → "MAFIA" / "مافيا"
- `home.subtitle` → "The Party Game" / "لعبة الحفلات"
- `home.createGame` → "Create Game" / "إنشاء لعبة"
- `home.joinGame` → "Join Game" / "انضمام للعبة"

**JoinRoomScreen:**
- `join.title` → "Join Room" / "انضمام لغرفة"
- `join.enterCode` → "Enter Room Code" / "أدخل رمز الغرفة"
- `join.askHost` → "Ask the host for the 6-character code" / "اطلب من المضيف الرمز المكوّن من 6 أحرف"
- `join.invalidCode` → "Please enter a 6-character room code." / "يرجى إدخال رمز غرفة مكوّن من 6 أحرف."
- `join.browsePublic` → "Browse Public Rooms" / "تصفّح الغرف العامة"
- `join.players` → "players" / "لاعبين"
- `join.by` → "by {{name}}" / "بواسطة {{name}}"
- `join.back` → "Back" / "رجوع"

**RoomLobbyScreen:**
- `lobby.roomCode` → "Room Code" / "رمز الغرفة"
- `lobby.tapToCopy` → "Tap to copy and share" / "انقر للنسخ والمشاركة"
- `lobby.copied` → "Copied!" / "تم النسخ!"
- `lobby.copiedMessage` → "Room code {{code}} copied to clipboard." / "تم نسخ رمز الغرفة {{code}}."
- `lobby.players` → "Players ({{count}})" / "اللاعبون ({{count}})"
- `lobby.roomSettings` → "Room Settings" / "إعدادات الغرفة"
- `lobby.discussionTime` → "Discussion Time" / "وقت النقاش"
- `lobby.seconds` → "s" / "ث"
- `lobby.enabledRoles` → "Enabled Roles" / "الأدوار المفعّلة"
- `lobby.needMore` → "Need {{count}} more player(s)" / "تحتاج {{count}} لاعبين إضافيين"
- `lobby.leaveRoom` → "Leave Room" / "مغادرة الغرفة"
- `lobby.leaveConfirm` → "Are you sure you want to leave?" / "هل أنت متأكد من المغادرة؟"
- `lobby.startGame` → "Start Game" / "بدء اللعبة"

**LocalSetupScreen:**
- `localSetup.title` → "Local Game" / "لعبة محلية"
- `localSetup.subtitle` → "Pass the phone to play" / "مرّر الهاتف للعب"
- `localSetup.players` → "Players" / "اللاعبون"
- `localSetup.playerNames` → "Player Names" / "أسماء اللاعبين"
- `localSetup.playerN` → "Player {{n}}" / "لاعب {{n}}"
- `localSetup.roles` → "Roles" / "الأدوار"
- `localSetup.sheikhDesc` → "Investigates a player each night" / "يحقق مع لاعب كل ليلة"
- `localSetup.girlDesc` → "Protects a player each night" / "تحمي لاعباً كل ليلة"
- `localSetup.boyDesc` → "Takes one last player when eliminated" / "يأخذ لاعباً أخيراً عند إقصائه"
- `localSetup.discussionTime` → "Discussion Time" / "وقت النقاش"
- `localSetup.startGame` → "Start Game" / "بدء اللعبة"
- `localSetup.fillNames` → "Fill in all player names to start" / "أدخل جميع أسماء اللاعبين للبدء"

**LanBrowserScreen:**
- `lan.title` → "LAN Game" / "لعبة شبكة محلية"
- `lan.subtitle` → "Play on the same Wi-Fi network" / "العب على نفس شبكة الواي فاي"
- `lan.yourName` → "Your Name" / "اسمك"
- `lan.enterName` → "Enter your display name" / "أدخل اسمك المعروض"
- `lan.hosting` → "Hosting" / "استضافة"
- `lan.stop` → "Stop" / "إيقاف"
- `lan.roomCode` → "Room Code" / "رمز الغرفة"
- `lan.playersConnected` → "{{count}} player(s) connected" / "{{count}} لاعب متصل"
- `lan.needMore` → "Need {{count}} more" / "تحتاج {{count}} إضافي"
- `lan.hostGame` → "Host a Game" / "استضافة لعبة"
- `lan.nearbyGames` → "Nearby Games ({{count}})" / "ألعاب قريبة ({{count}})"
- `lan.noGames` → "No games found on this network" / "لا توجد ألعاب على هذه الشبكة"
- `lan.joinManually` → "Join Manually" / "انضمام يدوي"
- `lan.scanQR` → "Scan QR Code" / "مسح رمز QR"
- `lan.experimental` → "Experimental — LAN networking not yet implemented" / "تجريبي — شبكة LAN غير مفعّلة بعد"
- `lan.join` → "Join" / "انضمام"
- `lan.comingSoon` → "Coming Soon" / "قريباً"

**SettingsScreen:**
- `settings.save` → "Save" / "حفظ"
- `settings.edit` → "Edit" / "تعديل"
- `settings.audio` → "Audio" / "الصوت"
- `settings.notifications` → "Notifications" / "الإشعارات"
- `settings.signOut` → "Sign Out" / "تسجيل الخروج"
- `settings.initialsV1` → "Initials (v1)" / "الأحرف الأولى (v1)"

**ModePickerModal** (if it has hardcoded mode descriptions):
- `modes.online` → "Online" / "أونلاين"
- `modes.onlineDesc` → "Play with friends anywhere" / "العب مع أصدقائك في أي مكان"
- `modes.lan` → "LAN" / "شبكة محلية"
- `modes.lanDesc` → "Same Wi-Fi network" / "على نفس شبكة الواي فاي"
- `modes.local` → "Local" / "محلي"
- `modes.localDesc` → "Pass the phone" / "مرّر الهاتف"

### Key Naming Convention

Follow existing pattern: `screen.element` (e.g., `auth.title`, `lobby.roomCode`, `localSetup.startGame`).

### Implementation Approach

- Add all new keys to both `en.json` and `ar.json`
- Replace hardcoded strings in each screen with `t("key")` or `t("key", { param })` for interpolation
- Do not touch keys that already exist and are already used correctly

---

## Execution Order

1. **AdapterManager + provider wiring** (foundation, unblocks everything)
2. **HomeScreen fix** (creates adapter, navigates with real roomId)
3. **JoinRoomScreen fix** (joins room via adapter)
4. **RoomLobbyScreen fix** (subscribes to adapter, wires all buttons)
5. **LocalSetupScreen fix** (navigation route + adapter manager)
6. **Localization pass** (all screens, en.json + ar.json)

Tasks 2-5 depend on Task 1. Task 6 is independent and can be parallelized.
