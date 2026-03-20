# Plan 5: Local Mode (Pass-the-Phone)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable single-device gameplay where one phone manages the entire game for in-person groups.

**Architecture:** In-memory game engine runs entirely on one device. No networking. Owner manages phases, phone is passed for private role viewing and voting. Adapter wraps `@mafia/engine` functions with React state.

**Tech Stack:** @mafia/engine, React state

**Depends on:** Plan 1 (game engine), Plan 2 (mobile app shell, GameAdapter interface)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md` — Local Mode section

---

### Task 1: Local Adapter

**Files:**
- Create: `mobile/src/adapters/local-adapter.ts`

- [ ] **Step 1: Implement LocalAdapter**

```typescript
import type { GameAdapter, ModeConfig } from "./types";
import {
  buildRoleList, shuffleArray, getNextPhase, getDeadlineMs,
  getWinnerFaction, getAliveCounts, shouldSkipAbilityPhase,
  resolvePublicVoting, resolveMafiaVoting, checkGirlProtection,
  isBoyRevengeEligible, isAbilityPhaseComplete, toFaction,
  type GameState, type PlayerState, type RoomSettings, type Vote,
  type AbilityAction, type PlayerRole,
} from "@mafia/engine";

type Callback<T> = (data: T) => void;

export class LocalAdapter implements GameAdapter {
  private settings: RoomSettings;
  private playerNames: string[];
  private gameState: GameState;
  private playerStates: PlayerState[] = [];
  private votes: Vote[] = [];
  private actions: AbilityAction[] = [];
  private stateCallbacks: Set<Callback<GameState>> = new Set();
  private playerCallbacks: Set<Callback<PlayerState[]>> = new Set();
  private voteCallbacks: Set<Callback<Vote[]>> = new Set();

  capabilities = { voice: false, push: false, chat: false, reactions: false };

  constructor() {
    this.settings = {} as RoomSettings;
    this.playerNames = [];
    this.gameState = { phase: "lobby", round: 0, votingSubRound: 0, tiedCandidates: [] };
  }

  async connect(config: Extract<ModeConfig, { mode: "local" }>): Promise<void> {
    this.playerNames = config.playerNames;
  }

  async disconnect(): Promise<void> { /* no-op */ }
  onConnectionLost(): void { /* no-op */ }
  async reconnect(): Promise<void> { /* no-op */ }

  async createRoom(settings: RoomSettings): Promise<string> {
    this.settings = settings;
    return "LOCAL";
  }

  async joinRoom(): Promise<void> { /* no-op */ }
  async leaveRoom(): Promise<void> { /* no-op */ }
  async updateSettings(settings: Partial<RoomSettings>): Promise<void> {
    this.settings = { ...this.settings, ...settings };
  }
  async kickPlayer(): Promise<void> { /* remove from playerNames */ }

  async startGame(): Promise<void> {
    const roles = shuffleArray(buildRoleList(this.playerNames.length, this.settings));
    this.playerStates = this.playerNames.map((name, i) => ({
      id: `local-${i}`,
      role: roles[i],
      isAlive: true,
    }));
    this.gameState = { phase: "cardDistribution", round: 1, votingSubRound: 0, tiedCandidates: [] };
    this.notifyAll();
  }

  async skipPhase(): Promise<void> {
    this.advancePhase();
  }

  // currentVoterId is set during pass-the-phone flow (tracks which player is voting)
  private currentVoterId: string = "";

  setCurrentVoter(playerId: string): void {
    this.currentVoterId = playerId;
  }

  async castPublicVote(targetId: string): Promise<void> {
    this.votes.push({ voterId: this.currentVoterId, targetId, phase: "publicVoting" });
    this.notifyVotes();
  }

  async skipPublicVote(): Promise<void> {
    this.votes.push({ voterId: this.currentVoterId, phase: "publicVoting" });
    this.notifyVotes();
  }

  async confirmPublicVoting(): Promise<void> {
    const result = resolvePublicVoting(this.votes, this.gameState.votingSubRound);
    if (result.type === "eliminate") {
      const player = this.playerStates.find(p => p.id === result.eliminatedId);
      if (player) {
        player.isAlive = false;
        player.eliminatedAtRound = this.gameState.round;
      }
    } else if (result.type === "runoff") {
      this.gameState.tiedCandidates = result.tiedCandidates;
      this.gameState.votingSubRound++;
      this.votes = [];
    }
    this.advancePhase();
  }

  // ... implement remaining methods similarly

  subscribeGameState(cb: Callback<GameState>): () => void {
    this.stateCallbacks.add(cb);
    cb(this.gameState);
    return () => this.stateCallbacks.delete(cb);
  }

  subscribePlayers(cb: Callback<PlayerState[]>): () => void {
    this.playerCallbacks.add(cb);
    cb(this.playerStates);
    return () => this.playerCallbacks.delete(cb);
  }

  subscribeVotes(cb: Callback<Vote[]>): () => void {
    this.voteCallbacks.add(cb);
    cb(this.votes);
    return () => this.voteCallbacks.delete(cb);
  }

  subscribeChat(): () => void { return () => {}; } // no chat in local mode

  private advancePhase(): void {
    const winner = getWinnerFaction(this.playerStates);
    if (winner) {
      this.gameState = { ...this.gameState, phase: "finished", winner };
    } else {
      let next = getNextPhase(this.gameState.phase);
      if (next === "abilityPhase" && shouldSkipAbilityPhase(getAliveCounts(this.playerStates))) {
        next = "mafiaVoting";
      }
      if (next === "discussion") {
        this.gameState.round++;
      }
      this.gameState = { ...this.gameState, phase: next, votingSubRound: 0, tiedCandidates: [] };
      this.votes = [];
      this.actions = [];
    }
    this.notifyAll();
  }

  private notifyAll(): void {
    this.stateCallbacks.forEach(cb => cb(this.gameState));
    this.playerCallbacks.forEach(cb => cb([...this.playerStates]));
  }

  private notifyVotes(): void {
    this.voteCallbacks.forEach(cb => cb([...this.votes]));
  }

  // Helper: get player's role (for pass-the-phone peek)
  getPlayerRole(index: number): { role: PlayerRole; mafiaTeammates?: string[] } {
    const player = this.playerStates[index];
    const teammates = player.role === "mafia"
      ? this.playerStates.filter(p => p.role === "mafia" && p.id !== player.id).map(p => this.playerNames[parseInt(p.id.split("-")[1])])
      : undefined;
    return { role: player.role, mafiaTeammates: teammates };
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add mobile/src/adapters/local-adapter.ts
git commit -m "feat(mobile): local adapter — in-memory game engine for pass-the-phone"
```

---

### Task 2: Local Game Setup Screen

**Files:**
- Create: `mobile/src/screens/LocalSetupScreen.tsx`

- [ ] **Step 1: Create LocalSetupScreen**

- Player count slider (4–20)
- Name entry for each player (text inputs, can scroll)
- Room settings (roles to enable, discussion duration)
- "Start Game" button

- [ ] **Step 2: Register in navigator, commit**

```bash
git add mobile/src/screens/LocalSetupScreen.tsx mobile/src/navigation/
git commit -m "feat(mobile): local game setup — player names and settings"
```

---

### Task 3: Private Peek Screen

**Files:**
- Create: `mobile/src/screens/PrivatePeekScreen.tsx`

- [ ] **Step 1: Create PrivatePeekScreen**

```typescript
import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";
import { RoleCard } from "../components/game/RoleCard";

interface Props {
  playerName: string;
  role: string;
  mafiaTeammates?: string[];
  onDone: () => void;
}

export function PrivatePeekScreen({ playerName, role, mafiaTeammates, onDone }: Props) {
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={styles.container}>
      {!revealed ? (
        <>
          <Text style={styles.passText}>Pass to</Text>
          <Text style={styles.playerName}>{playerName}</Text>
          <Pressable style={styles.peekButton} onPress={() => setRevealed(true)}>
            <Text style={styles.peekText}>Tap to reveal your role</Text>
          </Pressable>
        </>
      ) : (
        <>
          <RoleCard role={role} revealed mafiaTeammates={mafiaTeammates} />
          <Pressable style={styles.doneButton} onPress={() => { setRevealed(false); onDone(); }}>
            <Text style={styles.doneText}>Done — Pass to next player</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center", padding: spacing.xl },
  passText: { color: colors.textSecondary, fontSize: fontSize.lg, marginBottom: spacing.sm },
  playerName: { color: colors.textPrimary, fontSize: fontSize.xxl, fontWeight: "bold", marginBottom: spacing.xl },
  peekButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: 16,
  },
  peekText: { color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: "600" },
  doneButton: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    marginTop: spacing.xl,
  },
  doneText: { color: colors.textPrimary, fontSize: fontSize.md },
});
```

- [ ] **Step 2: Integrate into card distribution phase for local mode**

When `mode === "local"` and phase is `cardDistribution`:
- Iterate through each player
- Show PrivatePeekScreen for each
- After all players peek → advance to discussion

- [ ] **Step 3: Commit**

```bash
git add mobile/src/screens/PrivatePeekScreen.tsx
git commit -m "feat(mobile): private peek screen for local pass-the-phone"
```

---

### Task 4: Local Mode Voting Flow

**Files:**
- Modify: `mobile/src/components/game/phases/PublicVotingPhase.tsx`

- [ ] **Step 1: Add local voting mode**

In local mode, voting works differently:
- Owner manages the device
- Option A: Pass phone to each player to cast their vote (using PrivatePeekScreen pattern)
- Option B: Owner reads candidates aloud, players raise hands, owner enters votes

Implement Option A:
- For each alive player, show "Pass to [Name]" → reveal voting grid → cast vote → "Done" → next player
- After all players vote → owner confirms → resolve

- [ ] **Step 2: Add local mafia voting flow**

During mafia voting in local mode:
- Pass phone only to mafia players
- Non-mafia see nothing

- [ ] **Step 3: Add local ability flow**

During ability phase:
- Pass to sheikh (if alive) → select target → see result
- Pass to girl (if alive) → select target

- [ ] **Step 4: Commit**

```bash
git add mobile/src/components/game/phases/
git commit -m "feat(mobile): local mode voting and ability flows"
```

---

### Task 5: End-to-End Local Mode Test

- [ ] **Step 1: Play a full local game**

1. Set up 5 players with names
2. Start game → card distribution peek for each
3. Discussion (owner manages timer)
4. Public voting (pass phone)
5. Abilities (pass to sheikh/girl)
6. Mafia voting (pass to mafia)
7. Resolution → check win condition
8. Play until game ends

- [ ] **Step 2: Fix issues found**

- [ ] **Step 3: Commit**

```bash
git commit -m "fix(mobile): local mode polish from playtesting"
```
