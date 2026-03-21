# Plan 2: Mobile App Shell & Online Mode

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the React Native mobile app with Expo, connect to existing Convex backend for online play, implement all game screens and core gameplay flow.

**Architecture:** Expo managed workflow (with dev-client for LAN later), React Navigation stack, Convex React Native SDK for real-time state, shared translations from web app.

**Tech Stack:** Expo 52+, React Navigation 7, convex react-native, expo-av, expo-secure-store, i18next, react-native-reanimated

**Depends on:** Plan 1 (monorepo + shared game engine)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md`

---

### Task 1: Scaffold Expo Project

**Files:**
- Create: `mobile/` directory via `create-expo-app`
- Modify: `mobile/package.json`
- Modify: `mobile/app.json`
- Modify: `mobile/tsconfig.json`

- [ ] **Step 1: Create Expo project**

```bash
cd E:/self/mafia
npx create-expo-app@latest mobile --template blank-typescript
```

- [ ] **Step 2: Update app.json**

```json
{
  "expo": {
    "name": "Mafia",
    "slug": "mafia",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "mafia",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0a0a0f"
    },
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "com.mafia.game"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#0a0a0f"
      },
      "package": "com.mafia.game"
    },
    "plugins": [
      "expo-localization",
      "expo-secure-store"
    ]
  }
}
```

- [ ] **Step 3: Add dependencies**

```bash
cd mobile
npx expo install react-native-reanimated react-native-gesture-handler react-native-screens react-native-safe-area-context
npx expo install expo-localization expo-secure-store expo-av expo-linking expo-status-bar
pnpm add @react-navigation/native @react-navigation/native-stack
pnpm add convex react-native-get-random-values
pnpm add i18next react-i18next
pnpm add @mafia/engine@workspace:*
```

- [ ] **Step 4: Add workspace dependency link**

Ensure `mobile/package.json` has:
```json
"@mafia/engine": "workspace:*"
```

- [ ] **Step 5: Verify it runs**

```bash
cd mobile && npx expo start
```

Expected: Expo dev server launches, app loads on simulator/device

- [ ] **Step 6: Commit**

```bash
git add mobile/
git commit -m "chore: scaffold Expo mobile app in monorepo"
```

---

### Task 2: Project Structure & Theme Setup

**Files:**
- Create: `mobile/src/theme/colors.ts`
- Create: `mobile/src/theme/spacing.ts`
- Create: `mobile/src/theme/typography.ts`
- Create: `mobile/src/theme/index.ts`
- Create: `mobile/src/lib/styles.ts`

- [ ] **Step 1: Create color system matching web's dark theme**

`mobile/src/theme/colors.ts`:
```typescript
export const colors = {
  bg: "#0a0a0f",
  surface: "#141420",
  surfaceLight: "#1e1e2e",
  border: "rgba(255, 255, 255, 0.1)",
  textPrimary: "#ffffff",
  textSecondary: "rgba(255, 255, 255, 0.7)",
  textMuted: "rgba(255, 255, 255, 0.4)",
  primary: "#8311d4",
  primaryLight: "#9b3de0",
  error: "#ef4444",
  success: "#22c55e",
  mafia: "#ec1313",
  citizens: "#8311d4",
  frostedBg: "rgba(255, 255, 255, 0.05)",
  frostedBorder: "rgba(255, 255, 255, 0.1)",
} as const;
```

- [ ] **Step 2: Create spacing and typography**

`mobile/src/theme/spacing.ts`:
```typescript
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;
```

`mobile/src/theme/typography.ts`:
```typescript
import { Platform } from "react-native";

export const fonts = {
  regular: Platform.select({ ios: "System", android: "Roboto" })!,
  bold: Platform.select({ ios: "System", android: "Roboto" })!,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;
```

- [ ] **Step 3: Create barrel export and helper**

`mobile/src/theme/index.ts`:
```typescript
export { colors } from "./colors";
export { spacing } from "./spacing";
export { fonts, fontSize } from "./typography";
```

`mobile/src/lib/styles.ts`:
```typescript
import { StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  frostedCard: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 16,
    padding: spacing.md,
  },
});
```

- [ ] **Step 4: Commit**

```bash
git add mobile/src/theme/ mobile/src/lib/
git commit -m "feat(mobile): add theme system — colors, spacing, typography"
```

---

### Task 3: Navigation Setup

**Files:**
- Create: `mobile/src/navigation/RootNavigator.tsx`
- Create: `mobile/src/navigation/types.ts`
- Create: `mobile/src/screens/SplashScreen.tsx`
- Create: `mobile/src/screens/HomeScreen.tsx`
- Modify: `mobile/App.tsx`

- [ ] **Step 1: Define navigation types**

`mobile/src/navigation/types.ts`:
```typescript
export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Home: undefined;
  RoomLobby: { roomId: string; mode: "online" | "lan" | "local" };
  Game: { gameId: string; mode: "online" | "lan" | "local" };
  Settings: undefined;
  LocalSetup: undefined;
  LanBrowser: undefined;
};
```

- [ ] **Step 2: Create RootNavigator**

`mobile/src/navigation/RootNavigator.tsx`:
```typescript
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./types";
import { SplashScreen } from "../screens/SplashScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { colors } from "../theme";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

- [ ] **Step 3: Create placeholder screens**

`mobile/src/screens/SplashScreen.tsx`:
```typescript
import { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, fontSize } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export function SplashScreen({ navigation }: Props) {
  useEffect(() => {
    const timer = setTimeout(() => navigation.replace("Home"), 1500);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MAFIA</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" },
  title: { color: colors.textPrimary, fontSize: fontSize.xxl, fontWeight: "bold" },
});
```

`mobile/src/screens/HomeScreen.tsx`:
```typescript
import { View, Text, StyleSheet, Pressable } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export function HomeScreen({ navigation }: Props) {
  return (
    <View style={[commonStyles.screen, styles.container]}>
      <Text style={styles.title}>MAFIA</Text>
      <Pressable style={styles.button}>
        <Text style={styles.buttonText}>Create Game</Text>
      </Pressable>
      <Pressable style={styles.button}>
        <Text style={styles.buttonText}>Join Game</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: "center", alignItems: "center", padding: spacing.lg },
  title: { color: colors.textPrimary, fontSize: fontSize.xxl, fontWeight: "bold", marginBottom: spacing.xl },
  button: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
    width: "80%",
    alignItems: "center",
  },
  buttonText: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "600" },
});
```

- [ ] **Step 4: Wire up App.tsx**

```typescript
import "react-native-get-random-values";
import "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <RootNavigator />
    </GestureHandlerRootView>
  );
}
```

- [ ] **Step 5: Verify app launches with navigation**

Run: `cd mobile && npx expo start`
Expected: Splash screen → Home screen with two buttons

- [ ] **Step 6: Commit**

```bash
git add mobile/src/navigation/ mobile/src/screens/ mobile/App.tsx
git commit -m "feat(mobile): add stack navigation with splash and home screens"
```

---

### Task 4: Convex Integration (Online Mode)

**Files:**
- Create: `mobile/src/providers/ConvexProvider.tsx`
- Create: `mobile/src/lib/convex.ts`
- Modify: `mobile/App.tsx`

- [ ] **Step 1: Create Convex client setup**

`mobile/src/lib/convex.ts`:
```typescript
import { ConvexReactClient } from "convex/react";

const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL!;

export const convex = new ConvexReactClient(CONVEX_URL);
```

- [ ] **Step 2: Create ConvexProvider**

`mobile/src/providers/ConvexProvider.tsx`:
```typescript
import type { ReactNode } from "react";
import { ConvexProvider as BaseConvexProvider } from "convex/react";
import { convex } from "../lib/convex";

export function ConvexProvider({ children }: { children: ReactNode }) {
  return <BaseConvexProvider client={convex}>{children}</BaseConvexProvider>;
}
```

- [ ] **Step 3: Wrap app in ConvexProvider**

Update `mobile/App.tsx` to wrap `<RootNavigator />` in `<ConvexProvider>`.

- [ ] **Step 4: Add .env**

Create `mobile/.env`:
```
EXPO_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
```

- [ ] **Step 5: Verify Convex connects**

Add a temp query hook in HomeScreen to fetch rooms. Check console for successful Convex connection.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/providers/ mobile/src/lib/convex.ts mobile/App.tsx mobile/.env.example
git commit -m "feat(mobile): integrate Convex React Native client"
```

---

### Task 4.5: GameAdapter Interface & Online Adapter

**Files:**
- Create: `mobile/src/adapters/types.ts`
- Create: `mobile/src/adapters/online-adapter.ts`
- Create: `mobile/src/providers/AdapterProvider.tsx`

This is the **central abstraction** from the spec. All screens consume `GameAdapter`, not Convex directly. Plans 4 (LAN) and 5 (Local) implement this same interface.

- [ ] **Step 1: Define GameAdapter interface**

`mobile/src/adapters/types.ts` — copy the `GameAdapter` interface and `ModeConfig` type from the spec (`docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md`, GameAdapter Interface section). Include all methods: room management, voting (public + mafia), abilities, chat, subscriptions, capabilities, error types.

- [ ] **Step 2: Implement OnlineAdapter**

`mobile/src/adapters/online-adapter.ts`:
- Wraps Convex `useMutation` and `useQuery` calls
- `connect()` — authenticates with Convex
- `subscribeGameState()` — bridges Convex reactive queries to callback pattern
- All game actions delegate to Convex mutations
- `capabilities = { voice: true, push: true, chat: true, reactions: true }`

Key pattern for bridging Convex reactivity:
```typescript
subscribeGameState(cb: (state: GameState) => void): () => void {
  // Uses convex client.onUpdate() to bridge reactive queries to callbacks
  const unsubscribe = this.convexClient.onUpdate(
    api.games.getGameState,
    { gameId: this.gameId },
    (result) => cb(mapToGameState(result))
  );
  return unsubscribe;
}
```

- [ ] **Step 3: Create AdapterProvider**

`mobile/src/providers/AdapterProvider.tsx`:
```typescript
import { createContext, useContext, type ReactNode } from "react";
import type { GameAdapter } from "../adapters/types";

const AdapterContext = createContext<GameAdapter | null>(null);

export function AdapterProvider({ adapter, children }: { adapter: GameAdapter; children: ReactNode }) {
  return <AdapterContext.Provider value={adapter}>{children}</AdapterContext.Provider>;
}

export function useAdapter(): GameAdapter {
  const ctx = useContext(AdapterContext);
  if (!ctx) throw new Error("useAdapter must be used within AdapterProvider");
  return ctx;
}
```

- [ ] **Step 4: Commit**

```bash
git add mobile/src/adapters/ mobile/src/providers/AdapterProvider.tsx
git commit -m "feat(mobile): GameAdapter interface, OnlineAdapter, AdapterProvider"
```

**All subsequent tasks (5–20) should use `useAdapter()` instead of direct Convex calls.** This ensures LAN and Local modes work with zero screen changes.

---

### Task 5: Authentication Screen

**Files:**
- Create: `mobile/src/screens/AuthScreen.tsx`
- Create: `mobile/src/hooks/useAuth.ts`
- Modify: `mobile/src/navigation/RootNavigator.tsx`

- [ ] **Step 1: Create useAuth hook**

`mobile/src/hooks/useAuth.ts`:
```typescript
import { useConvexAuth } from "convex/react";

export function useAuth() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  return { isLoading, isAuthenticated };
}
```

- [ ] **Step 2: Create AuthScreen**

`mobile/src/screens/AuthScreen.tsx`:
```typescript
import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, spacing, fontSize } from "../theme";
import { commonStyles } from "../lib/styles";

type Props = NativeStackScreenProps<RootStackParamList, "Auth">;

export function AuthScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignIn = async () => {
    setLoading(true);
    setError("");
    try {
      // TODO: Convex auth sign-in via @convex-dev/auth
      // After successful auth, navigation will auto-redirect via auth state
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[commonStyles.screen, styles.container]}>
      <Text style={styles.title}>MAFIA</Text>
      <View style={[commonStyles.frostedCard, styles.form]}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={handleSignIn} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={styles.buttonText}>Sign In</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: "center", alignItems: "center", padding: spacing.lg },
  title: { color: colors.textPrimary, fontSize: fontSize.xxl, fontWeight: "bold", marginBottom: spacing.xl },
  form: { width: "90%" },
  input: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    fontSize: fontSize.md,
  },
  error: { color: colors.error, fontSize: fontSize.sm, marginBottom: spacing.sm },
  button: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "600" },
});
```

- [ ] **Step 3: Update RootNavigator with auth gate**

Add `Auth` screen. Update `SplashScreen` to check auth state and route to `Auth` or `Home`.

- [ ] **Step 4: Verify auth flow**

Run app → splash → auth screen → sign in → home screen

- [ ] **Step 5: Commit**

```bash
git add mobile/src/screens/AuthScreen.tsx mobile/src/hooks/useAuth.ts mobile/src/navigation/
git commit -m "feat(mobile): add auth screen with email/password sign-in"
```

---

### Task 6: Home Screen — Create & Join Room (Online)

**Files:**
- Modify: `mobile/src/screens/HomeScreen.tsx`
- Create: `mobile/src/screens/JoinRoomScreen.tsx`
- Create: `mobile/src/components/ModePickerModal.tsx`
- Create: `mobile/src/components/RoomSettingsSheet.tsx`

- [ ] **Step 1: Create ModePickerModal**

`mobile/src/components/ModePickerModal.tsx`:
```typescript
import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (mode: "online" | "lan" | "local") => void;
}

export function ModePickerModal({ visible, onClose, onSelect }: Props) {
  const modes = [
    { key: "online" as const, label: "Online", desc: "Play with anyone, voice chat" },
    { key: "lan" as const, label: "LAN", desc: "Same WiFi, no internet needed" },
    { key: "local" as const, label: "Local", desc: "Pass the phone" },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Game Mode</Text>
          {modes.map((m) => (
            <Pressable key={m.key} style={styles.option} onPress={() => onSelect(m.key)}>
              <Text style={styles.optionLabel}>{m.label}</Text>
              <Text style={styles.optionDesc}>{m.desc}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", alignItems: "center" },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    width: "85%",
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: "bold", marginBottom: spacing.md },
  option: {
    backgroundColor: colors.frostedBg,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionLabel: { color: colors.textPrimary, fontSize: fontSize.md, fontWeight: "600" },
  optionDesc: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 },
  cancel: { padding: spacing.md, alignItems: "center" },
  cancelText: { color: colors.textMuted, fontSize: fontSize.md },
});
```

- [ ] **Step 2: Create JoinRoomScreen**

`mobile/src/screens/JoinRoomScreen.tsx` with room code input field, join button, and online room browser.

- [ ] **Step 3: Update HomeScreen with mode picker and navigation**

Add mode picker modal trigger to "Create Game" button. "Join Game" navigates to JoinRoomScreen.

- [ ] **Step 4: Verify flow**

Create Game → Mode picker → (select Online) → Room settings → Create room via Convex mutation.

- [ ] **Step 5: Commit**

```bash
git add mobile/src/screens/ mobile/src/components/
git commit -m "feat(mobile): home screen with mode picker, create/join room"
```

---

### Task 7: Room Lobby Screen (Online)

**Files:**
- Create: `mobile/src/screens/RoomLobbyScreen.tsx`
- Create: `mobile/src/components/PlayerList.tsx`
- Create: `mobile/src/components/PlayerAvatar.tsx`

- [ ] **Step 1: Create PlayerAvatar component**

`mobile/src/components/PlayerAvatar.tsx`:
```typescript
import { View, Text, Image, StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

interface Props {
  name: string;
  avatarUrl?: string;
  size?: number;
  isAlive?: boolean;
}

export function PlayerAvatar({ name, avatarUrl, size = 48, isAlive = true }: Props) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2, opacity: isAlive ? 1 : 0.4 }]}>
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceLight,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  initials: { color: colors.textPrimary, fontWeight: "bold" },
});
```

- [ ] **Step 2: Create PlayerList component**

`mobile/src/components/PlayerList.tsx` — flat list of player avatars with names, uses Convex subscription to `players` query.

- [ ] **Step 3: Create RoomLobbyScreen**

`mobile/src/screens/RoomLobbyScreen.tsx`:
- Shows room code prominently
- Player list with real-time updates
- Room settings (owner-editable)
- "Start Game" button (owner only, validates min players)
- Uses Convex `useQuery` for room state and `useMutation` for startGame

- [ ] **Step 4: Register screen in navigator**

Add `RoomLobby` to `RootNavigator.tsx`.

- [ ] **Step 5: Verify end-to-end**

Create room on web → join on mobile → see player list update → start game from either side.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/screens/RoomLobbyScreen.tsx mobile/src/components/
git commit -m "feat(mobile): room lobby with real-time player list"
```

---

### Task 8: Game Screen Shell & Phase Router

**Files:**
- Create: `mobile/src/screens/GameScreen.tsx`
- Create: `mobile/src/components/game/PhaseRouter.tsx`
- Create: `mobile/src/components/game/PhaseHeader.tsx`
- Create: `mobile/src/hooks/useGameState.ts`

- [ ] **Step 1: Create useGameState hook**

`mobile/src/hooks/useGameState.ts`:
```typescript
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function useGameState(gameId: string) {
  const game = useQuery(api.games.getGameState, { gameId });
  const players = useQuery(api.players.getPlayers, { gameId });
  return { game, players, isLoading: game === undefined || players === undefined };
}
```

Note: Exact query names depend on actual Convex API exports. Adjust to match `web/convex/` function names.

- [ ] **Step 2: Create PhaseHeader**

`mobile/src/components/game/PhaseHeader.tsx`:
- Shows current phase name (localized)
- Countdown timer (if timed phase)
- Phase-specific icon/color

- [ ] **Step 3: Create PhaseRouter**

`mobile/src/components/game/PhaseRouter.tsx`:
```typescript
import type { GamePhase } from "@mafia/engine";
import { CardDistributionPhase } from "./phases/CardDistributionPhase";
import { DiscussionPhase } from "./phases/DiscussionPhase";
import { PublicVotingPhase } from "./phases/PublicVotingPhase";
import { AbilityPhase } from "./phases/AbilityPhase";
import { MafiaVotingPhase } from "./phases/MafiaVotingPhase";
import { ResolutionPhase } from "./phases/ResolutionPhase";
import { FinishedPhase } from "./phases/FinishedPhase";

interface Props {
  phase: GamePhase;
  gameId: string;
}

export function PhaseRouter({ phase, gameId }: Props) {
  switch (phase) {
    case "cardDistribution":
      return <CardDistributionPhase gameId={gameId} />;
    case "discussion":
      return <DiscussionPhase gameId={gameId} />;
    case "publicVoting":
      return <PublicVotingPhase gameId={gameId} />;
    case "abilityPhase":
      return <AbilityPhase gameId={gameId} />;
    case "mafiaVoting":
      return <MafiaVotingPhase gameId={gameId} />;
    case "resolution":
      return <ResolutionPhase gameId={gameId} />;
    case "finished":
      return <FinishedPhase gameId={gameId} />;
    default:
      return null;
  }
}
```

- [ ] **Step 4: Create GameScreen**

`mobile/src/screens/GameScreen.tsx`:
```typescript
import { View, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { useGameState } from "../hooks/useGameState";
import { PhaseRouter } from "../components/game/PhaseRouter";
import { PhaseHeader } from "../components/game/PhaseHeader";
import { colors } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Game">;

export function GameScreen({ route }: Props) {
  const { gameId } = route.params;
  const { game, players, isLoading } = useGameState(gameId);

  if (isLoading || !game) return null; // loading state

  return (
    <View style={styles.container}>
      <PhaseHeader phase={game.phase} deadline={game.phaseDeadline} />
      <PhaseRouter phase={game.phase} gameId={gameId} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
});
```

- [ ] **Step 5: Register Game screen in navigator, commit**

```bash
git add mobile/src/screens/GameScreen.tsx mobile/src/components/game/ mobile/src/hooks/
git commit -m "feat(mobile): game screen shell with phase router"
```

---

### Task 9: Card Distribution Phase

**Files:**
- Create: `mobile/src/components/game/phases/CardDistributionPhase.tsx`
- Create: `mobile/src/components/game/RoleCard.tsx`

- [ ] **Step 1: Create RoleCard with flip animation**

`mobile/src/components/game/RoleCard.tsx`:
- Uses `react-native-reanimated` for card flip animation
- Front: card back (mystery)
- Back: role name + faction color + role icon
- Mafia see their teammates listed below

- [ ] **Step 2: Create CardDistributionPhase**

Shows the RoleCard for current player. Uses Convex query to get the player's assigned role.

- [ ] **Step 3: Verify**

Start game → card distribution → see role card flip

- [ ] **Step 4: Commit**

```bash
git add mobile/src/components/game/phases/CardDistributionPhase.tsx mobile/src/components/game/RoleCard.tsx
git commit -m "feat(mobile): card distribution phase with flip animation"
```

---

### Task 10: Discussion Phase

**Files:**
- Create: `mobile/src/components/game/phases/DiscussionPhase.tsx`
- Create: `mobile/src/components/game/PlayerCircle.tsx`
- Create: `mobile/src/components/game/PhaseTimer.tsx`

- [ ] **Step 1: Create PhaseTimer**

`mobile/src/components/game/PhaseTimer.tsx`:
- Countdown from deadline
- Visual urgency at <30s (red color, subtle pulse)
- Shows mm:ss format

- [ ] **Step 2: Create PlayerCircle**

`mobile/src/components/game/PlayerCircle.tsx`:
- Grid/circle layout of player avatars
- Highlights alive/dead players
- Shows player names below avatars

- [ ] **Step 3: Create DiscussionPhase**

- Shows PlayerCircle + PhaseTimer
- Owner sees "Skip" button
- Placeholder for voice chat indicators (Plan 3)

- [ ] **Step 4: Commit**

```bash
git add mobile/src/components/game/phases/DiscussionPhase.tsx mobile/src/components/game/PlayerCircle.tsx mobile/src/components/game/PhaseTimer.tsx
git commit -m "feat(mobile): discussion phase with timer and player circle"
```

---

### Task 11: Public Voting Phase

**Files:**
- Create: `mobile/src/components/game/phases/PublicVotingPhase.tsx`
- Create: `mobile/src/components/game/VoteGrid.tsx`

- [ ] **Step 1: Create VoteGrid**

`mobile/src/components/game/VoteGrid.tsx`:
- Grid of alive players as voteable cards
- Shows current vote count per player
- Highlight selected vote
- "Skip" option
- Shows who voted for whom (voter visibility from T21)

- [ ] **Step 2: Create PublicVotingPhase**

- Shows VoteGrid + PhaseTimer
- "Confirm Vote" button
- Owner sees "Confirm Voting" to finalize
- Handles runoff state (shows only tied candidates)
- Emoji reaction picker during voting

- [ ] **Step 3: Wire up Convex mutations**

`castPublicVote`, `skipPublicVote`, `confirmPublicVoting` via `useMutation`.

- [ ] **Step 4: Commit**

```bash
git add mobile/src/components/game/phases/PublicVotingPhase.tsx mobile/src/components/game/VoteGrid.tsx
git commit -m "feat(mobile): public voting phase with vote grid and runoff"
```

---

### Task 12: Ability Phase

**Files:**
- Create: `mobile/src/components/game/phases/AbilityPhase.tsx`
- Create: `mobile/src/components/game/phases/SheikhAbility.tsx`
- Create: `mobile/src/components/game/phases/GirlAbility.tsx`
- Create: `mobile/src/components/game/phases/WaitingView.tsx`

- [ ] **Step 1: Create WaitingView**

Generic "waiting for other players" view with a subtle animation. Used for non-ability players during ability phase and for players waiting during mafia voting.

- [ ] **Step 2: Create SheikhAbility**

- Player selection grid (alive non-self)
- Confirm button
- Shows investigation result (faction) after confirmation
- Investigation history log

- [ ] **Step 3: Create GirlAbility**

- Player selection grid (alive players to protect)
- Confirm button
- Protection log

- [ ] **Step 4: Create AbilityPhase router**

`AbilityPhase.tsx`:
- If player is sheikh → SheikhAbility
- If player is girl → GirlAbility
- Otherwise → WaitingView

- [ ] **Step 5: Commit**

```bash
git add mobile/src/components/game/phases/
git commit -m "feat(mobile): ability phase — sheikh investigation, girl protection"
```

---

### Task 13: Mafia Voting Phase

**Files:**
- Create: `mobile/src/components/game/phases/MafiaVotingPhase.tsx`

- [ ] **Step 1: Create MafiaVotingPhase**

- If player is mafia: shows VoteGrid with non-mafia targets only, vote tally visible to mafia
- If player is not mafia: shows WaitingView
- Uses `castMafiaVote`, `confirmMafiaVoting` mutations

- [ ] **Step 2: Commit**

```bash
git add mobile/src/components/game/phases/MafiaVotingPhase.tsx
git commit -m "feat(mobile): mafia voting phase"
```

---

### Task 14: Resolution Phase & Boy Revenge

**Files:**
- Create: `mobile/src/components/game/phases/ResolutionPhase.tsx`
- Create: `mobile/src/components/game/phases/BoyRevenge.tsx`

- [ ] **Step 1: Create ResolutionPhase**

- Shows elimination announcement with animation
- If eliminated player is boy → shows BoyRevenge component

- [ ] **Step 2: Create BoyRevenge**

- Player selection grid for revenge target
- 30-second timer (BOY_REVENGE_MS)
- Confirm button

- [ ] **Step 3: Commit**

```bash
git add mobile/src/components/game/phases/ResolutionPhase.tsx mobile/src/components/game/phases/BoyRevenge.tsx
git commit -m "feat(mobile): resolution phase with boy revenge"
```

---

### Task 15: Game Over / Finished Phase

**Files:**
- Create: `mobile/src/components/game/phases/FinishedPhase.tsx`

- [ ] **Step 1: Create FinishedPhase**

- Winner announcement (Citizens/Mafia) with faction color
- Role reveal table (all players, their roles, alive/dead status)
- Player stats (games played, wins)
- "Play Again" button (creates new room with same settings)
- "Leave" button (returns to home)

- [ ] **Step 2: Commit**

```bash
git add mobile/src/components/game/phases/FinishedPhase.tsx
git commit -m "feat(mobile): game over screen with role reveal and stats"
```

---

### Task 16: Chat Drawer

**Files:**
- Create: `mobile/src/components/game/ChatDrawer.tsx`
- Create: `mobile/src/components/game/ChatMessage.tsx`
- Create: `mobile/src/components/game/ChatInput.tsx`

- [ ] **Step 1: Create ChatMessage component**

Renders a single chat message with sender avatar, name, text. Supports:
- Regular messages
- Template messages
- Anonymous mafia messages (shows "MAFIA" with red styling)
- Voice clip messages (play button)

- [ ] **Step 2: Create ChatInput**

- Text input with send button
- Template picker (quick messages)
- Voice clip picker
- Anonymous toggle (for mafia in public chat)

- [ ] **Step 3: Create ChatDrawer**

- Slide-in from right edge (gesture-based)
- Channel tabs: Public / Mafia (if mafia)
- Message list with real-time updates via Convex subscription
- Unread badge on closed drawer

- [ ] **Step 4: Integrate into GameScreen**

Add chat drawer overlay to GameScreen. Swipe-from-right to open.

- [ ] **Step 5: Commit**

```bash
git add mobile/src/components/game/ChatDrawer.tsx mobile/src/components/game/ChatMessage.tsx mobile/src/components/game/ChatInput.tsx mobile/src/screens/GameScreen.tsx
git commit -m "feat(mobile): chat drawer with public/mafia channels"
```

---

### Task 17: i18n Setup (EN/AR + RTL)

**Files:**
- Create: `mobile/src/i18n/index.ts`
- Create: `mobile/src/i18n/en.json` (symlink or copy from web)
- Create: `mobile/src/i18n/ar.json` (symlink or copy from web)
- Create: `mobile/src/hooks/useDirection.ts`

- [ ] **Step 1: Setup i18next**

`mobile/src/i18n/index.ts`:
```typescript
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { getLocales } from "expo-localization";
import en from "./en.json";
import ar from "./ar.json";

const deviceLocale = getLocales()[0]?.languageCode ?? "en";

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: deviceLocale === "ar" ? "ar" : "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
```

- [ ] **Step 2: Copy translations from web**

Copy `web/locales/en.json` and `web/locales/ar.json` to `mobile/src/i18n/`. Add mobile-specific keys for voice UI, LAN discovery, local mode prompts.

- [ ] **Step 3: Create useDirection hook**

`mobile/src/hooks/useDirection.ts`:
```typescript
import { I18nManager } from "react-native";
import { useTranslation } from "react-i18next";

export function useDirection() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  // Force RTL layout when Arabic is selected
  if (I18nManager.isRTL !== isRTL) {
    I18nManager.forceRTL(isRTL);
    // Note: requires app restart to take effect
  }

  return { isRTL, direction: isRTL ? "rtl" : "ltr" };
}
```

- [ ] **Step 4: Add language switcher to Settings screen**

- [ ] **Step 5: Commit**

```bash
git add mobile/src/i18n/ mobile/src/hooks/useDirection.ts
git commit -m "feat(mobile): i18n with EN/AR translations and RTL support"
```

---

### Task 18: Settings Screen

**Files:**
- Create: `mobile/src/screens/SettingsScreen.tsx`

- [ ] **Step 1: Create SettingsScreen**

- Display name edit
- Avatar (initials, no custom upload in v1)
- Language picker (EN/AR)
- Notification toggle
- Audio toggle
- Sign out button

- [ ] **Step 2: Register in navigator, commit**

```bash
git add mobile/src/screens/SettingsScreen.tsx mobile/src/navigation/
git commit -m "feat(mobile): settings screen with profile, language, audio prefs"
```

---

### Task 19: Emoji Reactions

**Files:**
- Create: `mobile/src/components/game/EmojiReactionPicker.tsx`
- Create: `mobile/src/components/game/EmojiReactionBadge.tsx`

- [ ] **Step 1: Create EmojiReactionPicker**

- Fixed set of emoji options
- Appears during public voting phase
- Sends reaction via Convex mutation

- [ ] **Step 2: Create EmojiReactionBadge**

- Shows on player avatar during voting
- Animates in/out

- [ ] **Step 3: Integrate into PublicVotingPhase, commit**

```bash
git add mobile/src/components/game/EmojiReactionPicker.tsx mobile/src/components/game/EmojiReactionBadge.tsx
git commit -m "feat(mobile): emoji reactions during voting"
```

---

### Task 20: Integration Test & Polish

- [ ] **Step 1: Full game flow test**

Play a complete game on mobile (online mode):
1. Sign in
2. Create room
3. Join from second device/web
4. Start game
5. Play through all phases
6. Verify win condition

- [ ] **Step 2: Fix any issues found**

- [ ] **Step 3: Final commit**

```bash
git commit -m "fix(mobile): polish and fixes from integration testing"
```
