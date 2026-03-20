# Plan 6: Push Notifications & Deep Linking

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add push notifications for game events and deep linking for room invites.

**Architecture:** Convex actions send push notifications via FCM (Android) and APNs (iOS) through expo-notifications. Deep links use `mafia://` URL scheme and universal links for room joins.

**Tech Stack:** expo-notifications, expo-linking, Convex actions, FCM/APNs

**Depends on:** Plan 2 (mobile app shell)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md` — Push Notifications & Deep Linking sections

---

### Task 1: Expo Notifications Setup

**Files:**
- Create: `mobile/src/notifications/setup.ts`
- Create: `mobile/src/notifications/handlers.ts`
- Modify: `mobile/App.tsx`

- [ ] **Step 1: Install**

```bash
cd mobile
npx expo install expo-notifications expo-device expo-constants
```

- [ ] **Step 2: Create notification setup**

`mobile/src/notifications/setup.ts`:
```typescript
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) return null;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("game", {
      name: "Game Events",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250],
    });
  }

  const token = await Notifications.getExpoPushTokenAsync();
  return token.data;
}
```

- [ ] **Step 3: Create notification handlers**

`mobile/src/notifications/handlers.ts`:
```typescript
import * as Notifications from "expo-notifications";
import type { NavigationContainerRef } from "@react-navigation/native";
import type { RootStackParamList } from "../navigation/types";

export function setupNotificationListeners(navigation: NavigationContainerRef<RootStackParamList>) {
  // Handle notification tapped (app was in background)
  Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (data.type === "game_starting" && data.roomId) {
      navigation.navigate("RoomLobby", { roomId: data.roomId, mode: "online" });
    }
    if (data.type === "phase_change" && data.gameId) {
      navigation.navigate("Game", { gameId: data.gameId, mode: "online" });
    }
  });
}
```

- [ ] **Step 4: Register push token with Convex on auth**

After sign-in, call a Convex mutation to store the push token in the users table.

- [ ] **Step 5: Commit**

```bash
git add mobile/src/notifications/ mobile/App.tsx
git commit -m "feat(mobile): push notification setup with expo-notifications"
```

---

### Task 2: Convex Push Notification Actions

**Files:**
- Create: `web/convex/pushNotifications.ts`
- Modify: `web/convex/schema.ts` — add pushToken to users
- Modify: `web/convex/stateMachine.ts` — trigger notifications on phase changes

- [ ] **Step 1: Add pushToken to users schema**

Add `pushTokens: v.optional(v.array(v.string()))` to users table (supports multiple devices).

- [ ] **Step 2: Create push notification action**

`web/convex/pushNotifications.ts`:
```typescript
"use node";
import { internalAction } from "./_generated/server";
import { v } from "convex/values";

export const sendPushNotification = internalAction({
  args: {
    tokens: v.array(v.string()),
    title: v.string(),
    body: v.string(),
    data: v.optional(v.any()),
  },
  handler: async (ctx, { tokens, title, body, data }) => {
    // Send via Expo Push API
    const messages = tokens.map((token) => ({
      to: token,
      title,
      body,
      data,
      sound: "default",
      channelId: "game",
    }));

    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(messages),
    });
  },
});
```

- [ ] **Step 3: Hook into state machine**

In `stateMachine.ts` `transitionCore()`, after phase change, schedule push notification action:
- Discussion: "Discussion phase — join the conversation"
- PublicVoting: "It's voting time!"
- Finished: "Game over! [faction] wins"

- [ ] **Step 4: Add savePushToken mutation**

```typescript
export const savePushToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const userId = await requireAuthUserId(ctx);
    const user = await ctx.db.get(userId);
    const tokens = user?.pushTokens ?? [];
    if (!tokens.includes(token)) {
      await ctx.db.patch(userId, { pushTokens: [...tokens, token] });
    }
  },
});
```

- [ ] **Step 5: Commit**

```bash
git add web/convex/pushNotifications.ts web/convex/schema.ts web/convex/stateMachine.ts
git commit -m "feat: push notifications via Expo Push API on phase changes"
```

---

### Task 3: Deep Linking

**Files:**
- Create: `mobile/src/linking/config.ts`
- Modify: `mobile/src/navigation/RootNavigator.tsx`
- Modify: `mobile/app.json`

- [ ] **Step 1: Configure URL scheme in app.json**

Already set `"scheme": "mafia"` in Task 1. Verify it's there.

- [ ] **Step 2: Create linking configuration**

`mobile/src/linking/config.ts`:
```typescript
import type { LinkingOptions } from "@react-navigation/native";
import type { RootStackParamList } from "../navigation/types";
import * as Linking from "expo-linking";

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    Linking.createURL("/"),      // mafia://
    "https://yourdomain.com",    // universal links
  ],
  config: {
    screens: {
      RoomLobby: {
        path: "join/:roomId",
        parse: { roomId: (roomId: string) => roomId },
      },
      LanBrowser: "lan/:hostIp/:roomCode",
    },
  },
};
```

- [ ] **Step 3: Pass linking config to NavigationContainer**

```typescript
<NavigationContainer linking={linking}>
```

- [ ] **Step 4: Handle deep link on cold start**

When app opens via `mafia://join/ROOMCODE`:
- If authenticated → navigate to RoomLobby with roomId
- If not authenticated → navigate to Auth, then redirect after login

- [ ] **Step 5: Test deep links**

```bash
# Android
adb shell am start -a android.intent.action.VIEW -d "mafia://join/ABC123"

# iOS
xcrun simctl openurl booted "mafia://join/ABC123"
```

- [ ] **Step 6: Commit**

```bash
git add mobile/src/linking/ mobile/src/navigation/ mobile/app.json
git commit -m "feat(mobile): deep linking — mafia:// scheme for room invites"
```

---

### Task 4: Share & Invite Flow

**Files:**
- Create: `mobile/src/components/ShareButton.tsx`
- Modify: `mobile/src/screens/RoomLobbyScreen.tsx`

- [ ] **Step 1: Create ShareButton**

```typescript
import { Share, Pressable, Text } from "react-native";

interface Props {
  roomCode: string;
}

export function ShareButton({ roomCode }: Props) {
  const handleShare = async () => {
    await Share.share({
      message: `Join my Mafia game! Room code: ${roomCode}\n\nOpen in app: mafia://join/${roomCode}`,
    });
  };

  return (
    <Pressable onPress={handleShare}>
      <Text>Share Invite</Text>
    </Pressable>
  );
}
```

- [ ] **Step 2: Add ShareButton to RoomLobbyScreen**

Next to room code display, add share button.

- [ ] **Step 3: Commit**

```bash
git add mobile/src/components/ShareButton.tsx mobile/src/screens/RoomLobbyScreen.tsx
git commit -m "feat(mobile): share invite with room code and deep link"
```
