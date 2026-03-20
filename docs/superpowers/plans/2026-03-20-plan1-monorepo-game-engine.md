# Plan 1: Monorepo Setup & Shared Game Engine

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract pure game logic from Convex into a shared `@mafia/engine` package, set up monorepo tooling, and refactor Convex functions to import from the shared package.

**Architecture:** pnpm workspaces monorepo with three packages: `web/` (existing Next.js), `mobile/` (future React Native), `packages/game-engine/` (shared pure logic). Game engine contains zero DB/Convex dependencies — only pure TypeScript functions. Convex functions delegate rule logic to the engine.

**Tech Stack:** pnpm workspaces, TypeScript, vitest (engine tests)

**Spec:** `docs/superpowers/specs/2026-03-20-mafia-mobile-app-design.md`

---

### Task 1: Initialize pnpm Monorepo

**Files:**
- Create: `pnpm-workspace.yaml`
- Create: `package.json` (root)
- Modify: `web/package.json`

- [ ] **Step 1: Create root pnpm-workspace.yaml**

```yaml
packages:
  - "web"
  - "mobile"
  - "packages/*"
```

- [ ] **Step 2: Create root package.json**

```json
{
  "name": "mafia",
  "private": true,
  "scripts": {
    "dev:web": "pnpm --filter web dev",
    "build:web": "pnpm --filter web build",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck",
    "test:engine": "pnpm --filter @mafia/engine test"
  },
  "engines": {
    "node": ">=20"
  }
}
```

- [ ] **Step 3: Verify web app still works**

Run: `cd web && pnpm install && pnpm dev`
Expected: Next.js dev server starts without errors

- [ ] **Step 4: Commit**

```bash
git add pnpm-workspace.yaml package.json web/package.json
git commit -m "chore: initialize pnpm monorepo workspace"
```

---

### Task 2: Scaffold Game Engine Package

**Files:**
- Create: `packages/game-engine/package.json`
- Create: `packages/game-engine/tsconfig.json`
- Create: `packages/game-engine/vitest.config.ts`
- Create: `packages/game-engine/src/index.ts`
- Create: `packages/game-engine/src/types.ts`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "@mafia/engine",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "~5.8.0",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create vitest.config.ts**

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
```

- [ ] **Step 4: Create src/types.ts with core types extracted from Convex schema**

Port types from `web/convex/schema.ts`. These are the pure type definitions with no Convex dependencies:

```typescript
export const GAME_PHASES = [
  "lobby",
  "cardDistribution",
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
  "endCheck",
  "finished",
] as const;

export type GamePhase = (typeof GAME_PHASES)[number];

export const PLAYER_ROLES = ["mafia", "citizen", "sheikh", "girl", "boy"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export const FACTIONS = ["mafia", "citizens"] as const;
export type Faction = (typeof FACTIONS)[number];

export const ACTION_ROLES = ["sheikh", "girl", "boy"] as const;
export type ActionRole = (typeof ACTION_ROLES)[number];

export type MemeLevel = "normal" | "fun" | "chaos";

export interface RoomSettings {
  discussionDuration: number;
  maxPlayers: number;
  enableSheikh: boolean;
  enableGirl: boolean;
  enableBoy: boolean;
  memeLevel: MemeLevel;
  isPublic: boolean;
  password?: string;
  customMafiaCount?: number;
  publicVotingDuration?: number | null;
  abilityPhaseDuration?: number | null;
  mafiaVotingDuration?: number | null;
}

export interface PlayerState {
  id: string;
  role: PlayerRole;
  isAlive: boolean;
  eliminatedAtRound?: number;
}

export interface GameState {
  phase: GamePhase;
  round: number;
  votingSubRound: number;
  tiedCandidates: string[];
  winner?: Faction;
}

export interface Vote {
  voterId: string;
  targetId?: string; // undefined = skip
  phase: "publicVoting" | "mafiaVoting";
}

export interface AbilityAction {
  role: ActionRole;
  actorId: string;
  targetId: string;
  result?: Faction; // sheikh investigation result
  confirmed: boolean;
}
```

- [ ] **Step 5: Create src/index.ts barrel export**

```typescript
export * from "./types.js";
```

- [ ] **Step 6: Install and verify**

Run: `cd packages/game-engine && pnpm install && pnpm typecheck`
Expected: No errors

- [ ] **Step 7: Commit**

```bash
git add packages/game-engine/
git commit -m "chore: scaffold @mafia/engine package with core types"
```

---

### Task 3: Extract Game Rules Module

**Files:**
- Create: `packages/game-engine/src/rules.ts`
- Create: `packages/game-engine/src/rules.test.ts`
- Reference: `web/convex/lib/gameRules.ts`

- [ ] **Step 1: Write failing tests for game rules**

```typescript
import { describe, expect, it } from "vitest";
import { getAutoMafiaCount, getMaxAllowedMafia, validateMafiaCount } from "./rules.js";

describe("getAutoMafiaCount", () => {
  it("returns 1 for 4-5 players", () => {
    expect(getAutoMafiaCount(4)).toBe(1);
    expect(getAutoMafiaCount(5)).toBe(1);
  });
  it("returns 2 for 6-8 players", () => {
    expect(getAutoMafiaCount(6)).toBe(2);
    expect(getAutoMafiaCount(8)).toBe(2);
  });
  it("returns 3 for 9-12 players", () => {
    expect(getAutoMafiaCount(9)).toBe(3);
    expect(getAutoMafiaCount(12)).toBe(3);
  });
  it("returns 4 for 13+ players", () => {
    expect(getAutoMafiaCount(13)).toBe(4);
    expect(getAutoMafiaCount(20)).toBe(4);
  });
});

describe("getMaxAllowedMafia", () => {
  it("returns max(1, ceil(n/2) - 1)", () => {
    expect(getMaxAllowedMafia(4)).toBe(1);
    expect(getMaxAllowedMafia(5)).toBe(2);
    expect(getMaxAllowedMafia(6)).toBe(2);
    expect(getMaxAllowedMafia(10)).toBe(4);
  });
});

describe("validateMafiaCount", () => {
  it("accepts valid count", () => {
    expect(validateMafiaCount(2, 8).valid).toBe(true);
  });
  it("rejects count exceeding max", () => {
    const result = validateMafiaCount(5, 8);
    expect(result.valid).toBe(false);
  });
  it("rejects zero", () => {
    expect(validateMafiaCount(0, 8).valid).toBe(false);
  });
  it("rejects non-integer", () => {
    expect(validateMafiaCount(1.5, 8).valid).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL — module not found

- [ ] **Step 3: Implement rules.ts**

Port from `web/convex/lib/gameRules.ts`:

```typescript
export function getAutoMafiaCount(playerCount: number): number {
  if (playerCount <= 5) return 1;
  if (playerCount <= 8) return 2;
  if (playerCount <= 12) return 3;
  return 4;
}

export function getMaxAllowedMafia(playerCount: number): number {
  return Math.max(1, Math.ceil(playerCount / 2) - 1);
}

export function validateMafiaCount(
  mafiaCount: number,
  playerCount: number,
): { valid: boolean; maxAllowed: number; error?: string } {
  const maxAllowed = getMaxAllowedMafia(playerCount);
  if (!Number.isInteger(mafiaCount) || mafiaCount < 1) {
    return { valid: false, maxAllowed, error: "Mafia count must be a positive integer" };
  }
  if (mafiaCount > maxAllowed) {
    return { valid: false, maxAllowed, error: `Mafia count cannot exceed ${maxAllowed}` };
  }
  return { valid: true, maxAllowed };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

- [ ] **Step 5: Export from index.ts**

Add to `packages/game-engine/src/index.ts`:
```typescript
export * from "./rules.js";
```

- [ ] **Step 6: Commit**

```bash
git add packages/game-engine/src/rules.ts packages/game-engine/src/rules.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add game rules — mafia count, validation"
```

---

### Task 4: Extract Card Distribution Logic

**Files:**
- Create: `packages/game-engine/src/card-distribution.ts`
- Create: `packages/game-engine/src/card-distribution.test.ts`
- Reference: `web/convex/cardDistribution.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { buildRoleList } from "./card-distribution.js";
import type { RoomSettings } from "./types.js";

const defaultSettings: RoomSettings = {
  discussionDuration: 120,
  maxPlayers: 12,
  enableSheikh: true,
  enableGirl: true,
  enableBoy: true,
  memeLevel: "normal",
  isPublic: true,
};

describe("buildRoleList", () => {
  it("assigns correct mafia count for 6 players", () => {
    const roles = buildRoleList(6, defaultSettings);
    expect(roles).toHaveLength(6);
    expect(roles.filter((r) => r === "mafia")).toHaveLength(2);
  });

  it("includes sheikh, girl, boy when enabled", () => {
    const roles = buildRoleList(8, defaultSettings);
    expect(roles).toContain("sheikh");
    expect(roles).toContain("girl");
    expect(roles).toContain("boy");
  });

  it("excludes sheikh when disabled", () => {
    const roles = buildRoleList(8, { ...defaultSettings, enableSheikh: false });
    expect(roles).not.toContain("sheikh");
  });

  it("respects custom mafia count", () => {
    const roles = buildRoleList(8, { ...defaultSettings, customMafiaCount: 3 });
    expect(roles.filter((r) => r === "mafia")).toHaveLength(3);
  });

  it("fills remaining slots with citizen", () => {
    const roles = buildRoleList(6, defaultSettings);
    const mafia = roles.filter((r) => r === "mafia").length;
    const specials = roles.filter((r) => ["sheikh", "girl", "boy"].includes(r)).length;
    const citizens = roles.filter((r) => r === "citizen").length;
    expect(mafia + specials + citizens).toBe(6);
  });

  it("skips special roles if not enough citizen slots", () => {
    // 4 players, 1 mafia = 3 citizen slots for sheikh+girl+boy+citizens
    const roles = buildRoleList(4, defaultSettings);
    expect(roles).toHaveLength(4);
    expect(roles.filter((r) => r === "mafia")).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 3: Implement card-distribution.ts**

```typescript
import type { PlayerRole, RoomSettings } from "./types.js";
import { getAutoMafiaCount, validateMafiaCount } from "./rules.js";

export function buildRoleList(playerCount: number, settings: RoomSettings): PlayerRole[] {
  const mafiaCount =
    settings.customMafiaCount != null && validateMafiaCount(settings.customMafiaCount, playerCount).valid
      ? settings.customMafiaCount
      : getAutoMafiaCount(playerCount);

  const roles: PlayerRole[] = [];

  // Add mafia
  for (let i = 0; i < mafiaCount; i++) {
    roles.push("mafia");
  }

  // Add special citizen roles in priority order (if enabled and slots remain)
  let citizenSlots = playerCount - mafiaCount;
  const specialRoles: { role: PlayerRole; enabled: boolean }[] = [
    { role: "sheikh", enabled: settings.enableSheikh },
    { role: "girl", enabled: settings.enableGirl },
    { role: "boy", enabled: settings.enableBoy },
  ];

  for (const { role, enabled } of specialRoles) {
    if (enabled && citizenSlots > 0) {
      roles.push(role);
      citizenSlots--;
    }
  }

  // Fill remaining with plain citizens
  for (let i = 0; i < citizenSlots; i++) {
    roles.push("citizen");
  }

  return roles;
}

/**
 * Fisher-Yates shuffle using crypto.getRandomValues for secure randomization.
 */
export function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getSecureRandomInt(maxExclusive: number): number {
  if (typeof globalThis.crypto !== "undefined") {
    const array = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let value: number;
    do {
      globalThis.crypto.getRandomValues(array);
      value = array[0];
    } while (value >= limit);
    return value % maxExclusive;
  }
  // Fallback for environments without crypto
  return Math.floor(Math.random() * maxExclusive);
}
```

- [ ] **Step 4: Run tests**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

- [ ] **Step 5: Export and commit**

Add to index.ts: `export * from "./card-distribution.js";`

```bash
git add packages/game-engine/src/card-distribution.ts packages/game-engine/src/card-distribution.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add card distribution — role list building, shuffle"
```

---

### Task 5: Extract Win Conditions & Alive Counts

**Files:**
- Create: `packages/game-engine/src/win-conditions.ts`
- Create: `packages/game-engine/src/win-conditions.test.ts`
- Reference: `web/convex/stateMachine.ts`, `web/convex/resolution.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { getAliveCounts, getWinnerFaction } from "./win-conditions.js";
import type { PlayerState } from "./types.js";

function makePlayers(...roles: Array<[string, boolean]>): PlayerState[] {
  return roles.map(([role, isAlive], i) => ({
    id: `p${i}`,
    role: role as PlayerState["role"],
    isAlive,
  }));
}

describe("getAliveCounts", () => {
  it("counts alive mafia and citizens", () => {
    const players = makePlayers(["mafia", true], ["citizen", true], ["sheikh", false], ["girl", true]);
    const counts = getAliveCounts(players);
    expect(counts.aliveMafia).toBe(1);
    expect(counts.aliveCitizens).toBe(2);
    expect(counts.alivePlayers).toBe(3);
  });

  it("classifies sheikh, girl, boy as citizens", () => {
    const players = makePlayers(["sheikh", true], ["girl", true], ["boy", true]);
    const counts = getAliveCounts(players);
    expect(counts.aliveCitizens).toBe(3);
    expect(counts.aliveMafia).toBe(0);
  });
});

describe("getWinnerFaction", () => {
  it("citizens win when all mafia dead", () => {
    const players = makePlayers(["mafia", false], ["citizen", true], ["citizen", true]);
    expect(getWinnerFaction(players)).toBe("citizens");
  });

  it("mafia wins when mafia >= citizens", () => {
    const players = makePlayers(["mafia", true], ["citizen", true]);
    expect(getWinnerFaction(players)).toBe("mafia");
  });

  it("returns null when game continues", () => {
    const players = makePlayers(["mafia", true], ["citizen", true], ["citizen", true]);
    expect(getWinnerFaction(players)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 3: Implement**

```typescript
import type { Faction, PlayerState } from "./types.js";

export function toFaction(role: PlayerState["role"]): Faction {
  return role === "mafia" ? "mafia" : "citizens";
}

export interface AliveCounts {
  alivePlayers: number;
  aliveMafia: number;
  aliveCitizens: number;
  hasAliveSheikh: boolean;
  hasAliveGirl: boolean;
  hasAliveBoy: boolean;
}

export function getAliveCounts(players: PlayerState[]): AliveCounts {
  let aliveMafia = 0;
  let aliveCitizens = 0;
  let hasAliveSheikh = false;
  let hasAliveGirl = false;
  let hasAliveBoy = false;

  for (const p of players) {
    if (!p.isAlive) continue;
    if (p.role === "mafia") {
      aliveMafia++;
    } else {
      aliveCitizens++;
      if (p.role === "sheikh") hasAliveSheikh = true;
      if (p.role === "girl") hasAliveGirl = true;
      if (p.role === "boy") hasAliveBoy = true;
    }
  }

  return {
    alivePlayers: aliveMafia + aliveCitizens,
    aliveMafia,
    aliveCitizens,
    hasAliveSheikh,
    hasAliveGirl,
    hasAliveBoy,
  };
}

export function getWinnerFaction(players: PlayerState[]): Faction | null {
  const { aliveMafia, aliveCitizens } = getAliveCounts(players);
  if (aliveMafia === 0) return "citizens";
  if (aliveMafia >= aliveCitizens) return "mafia";
  return null;
}
```

- [ ] **Step 4: Run tests, export, commit**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

Add to index.ts: `export * from "./win-conditions.js";`

```bash
git add packages/game-engine/src/win-conditions.ts packages/game-engine/src/win-conditions.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add win conditions and alive count logic"
```

---

### Task 6: Extract Voting Logic

**Files:**
- Create: `packages/game-engine/src/voting.ts`
- Create: `packages/game-engine/src/voting.test.ts`
- Reference: `web/convex/publicVoting.ts`, `web/convex/mafiaVoting.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import {
  tallyVotes,
  resolvePublicVoting,
  resolveMafiaVoting,
  MAX_PUBLIC_RUNOFF_SUBROUNDS,
} from "./voting.js";
import type { Vote } from "./types.js";

describe("tallyVotes", () => {
  it("counts votes per target", () => {
    const votes: Vote[] = [
      { voterId: "a", targetId: "x", phase: "publicVoting" },
      { voterId: "b", targetId: "x", phase: "publicVoting" },
      { voterId: "c", targetId: "y", phase: "publicVoting" },
    ];
    const tally = tallyVotes(votes);
    expect(tally.get("x")).toBe(2);
    expect(tally.get("y")).toBe(1);
  });

  it("counts skip votes", () => {
    const votes: Vote[] = [
      { voterId: "a", phase: "publicVoting" }, // skip
      { voterId: "b", targetId: "x", phase: "publicVoting" },
    ];
    const tally = tallyVotes(votes);
    expect(tally.get("__skip__")).toBe(1);
    expect(tally.get("x")).toBe(1);
  });
});

describe("resolvePublicVoting", () => {
  it("eliminates single leader", () => {
    const votes: Vote[] = [
      { voterId: "a", targetId: "x", phase: "publicVoting" },
      { voterId: "b", targetId: "x", phase: "publicVoting" },
      { voterId: "c", targetId: "y", phase: "publicVoting" },
    ];
    const result = resolvePublicVoting(votes, 0);
    expect(result.type).toBe("eliminate");
    expect(result.eliminatedId).toBe("x");
  });

  it("triggers runoff on tie at subround 0", () => {
    const votes: Vote[] = [
      { voterId: "a", targetId: "x", phase: "publicVoting" },
      { voterId: "b", targetId: "y", phase: "publicVoting" },
    ];
    const result = resolvePublicVoting(votes, 0);
    expect(result.type).toBe("runoff");
    expect(result.tiedCandidates).toEqual(expect.arrayContaining(["x", "y"]));
  });

  it("no elimination on tie after max subrounds", () => {
    const votes: Vote[] = [
      { voterId: "a", targetId: "x", phase: "publicVoting" },
      { voterId: "b", targetId: "y", phase: "publicVoting" },
    ];
    const result = resolvePublicVoting(votes, MAX_PUBLIC_RUNOFF_SUBROUNDS);
    expect(result.type).toBe("no_elimination");
  });

  it("skip votes block elimination", () => {
    const votes: Vote[] = [
      { voterId: "a", phase: "publicVoting" }, // skip
      { voterId: "b", phase: "publicVoting" }, // skip
      { voterId: "c", targetId: "x", phase: "publicVoting" },
    ];
    const result = resolvePublicVoting(votes, 0);
    expect(result.type).toBe("no_elimination");
  });

  it("no votes = no elimination", () => {
    const result = resolvePublicVoting([], 0);
    expect(result.type).toBe("no_elimination");
  });
});

describe("resolveMafiaVoting", () => {
  it("eliminates single leader", () => {
    const votes: Vote[] = [
      { voterId: "m1", targetId: "c1", phase: "mafiaVoting" },
      { voterId: "m2", targetId: "c1", phase: "mafiaVoting" },
    ];
    const result = resolveMafiaVoting(votes);
    expect(result.eliminatedId).toBe("c1");
    expect(result.wasRandomTieBreak).toBe(false);
  });

  it("randomly picks on tie", () => {
    const votes: Vote[] = [
      { voterId: "m1", targetId: "c1", phase: "mafiaVoting" },
      { voterId: "m2", targetId: "c2", phase: "mafiaVoting" },
    ];
    const result = resolveMafiaVoting(votes);
    expect(["c1", "c2"]).toContain(result.eliminatedId);
    expect(result.wasRandomTieBreak).toBe(true);
  });

  it("no votes = no elimination", () => {
    const result = resolveMafiaVoting([]);
    expect(result.eliminatedId).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 3: Implement voting.ts**

```typescript
import type { Vote } from "./types.js";

export const MAX_PUBLIC_RUNOFF_SUBROUNDS = 1;
const SKIP_KEY = "__skip__";

export function tallyVotes(votes: Vote[]): Map<string, number> {
  const tally = new Map<string, number>();
  for (const vote of votes) {
    const key = vote.targetId ?? SKIP_KEY;
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
  return tally;
}

export type PublicVotingResult =
  | { type: "eliminate"; eliminatedId: string }
  | { type: "runoff"; tiedCandidates: string[] }
  | { type: "no_elimination" };

export function resolvePublicVoting(votes: Vote[], currentSubRound: number): PublicVotingResult {
  if (votes.length === 0) return { type: "no_elimination" };

  const tally = tallyVotes(votes);
  const skipCount = tally.get(SKIP_KEY) ?? 0;
  tally.delete(SKIP_KEY);

  if (tally.size === 0) return { type: "no_elimination" };

  const maxVotes = Math.max(...tally.values());

  // Skip votes block elimination if they're the majority
  if (skipCount >= maxVotes) return { type: "no_elimination" };

  const leaders = [...tally.entries()].filter(([, count]) => count === maxVotes).map(([id]) => id);

  if (leaders.length === 1) {
    return { type: "eliminate", eliminatedId: leaders[0] };
  }

  // Tie
  if (currentSubRound < MAX_PUBLIC_RUNOFF_SUBROUNDS) {
    return { type: "runoff", tiedCandidates: leaders };
  }

  return { type: "no_elimination" };
}

export interface MafiaVotingResult {
  eliminatedId: string | null;
  wasRandomTieBreak: boolean;
}

export function resolveMafiaVoting(votes: Vote[]): MafiaVotingResult {
  const tally = tallyVotes(votes);
  tally.delete(SKIP_KEY); // mafia doesn't skip

  if (tally.size === 0) return { eliminatedId: null, wasRandomTieBreak: false };

  const maxVotes = Math.max(...tally.values());
  const leaders = [...tally.entries()].filter(([, count]) => count === maxVotes).map(([id]) => id);

  if (leaders.length === 1) {
    return { eliminatedId: leaders[0], wasRandomTieBreak: false };
  }

  // Random tie-break
  const picked = leaders[Math.floor(Math.random() * leaders.length)];
  return { eliminatedId: picked, wasRandomTieBreak: true };
}
```

- [ ] **Step 4: Run tests, export, commit**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

Add to index.ts: `export * from "./voting.js";`

```bash
git add packages/game-engine/src/voting.ts packages/game-engine/src/voting.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add voting logic — public tally, runoff, mafia tie-break"
```

---

### Task 7: Extract Phase Transition Logic

**Files:**
- Create: `packages/game-engine/src/phase-machine.ts`
- Create: `packages/game-engine/src/phase-machine.test.ts`
- Reference: `web/convex/stateMachine.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import { getNextPhase, isTimedPhase, getDeadlineMs, shouldSkipAbilityPhase } from "./phase-machine.js";
import type { GamePhase, RoomSettings } from "./types.js";
import type { AliveCounts } from "./win-conditions.js";

const defaultSettings: RoomSettings = {
  discussionDuration: 120,
  maxPlayers: 12,
  enableSheikh: true,
  enableGirl: true,
  enableBoy: true,
  memeLevel: "normal",
  isPublic: true,
};

describe("getNextPhase", () => {
  it("follows standard order", () => {
    expect(getNextPhase("lobby")).toBe("cardDistribution");
    expect(getNextPhase("cardDistribution")).toBe("discussion");
    expect(getNextPhase("discussion")).toBe("publicVoting");
    expect(getNextPhase("publicVoting")).toBe("abilityPhase");
    expect(getNextPhase("abilityPhase")).toBe("mafiaVoting");
    expect(getNextPhase("mafiaVoting")).toBe("resolution");
    expect(getNextPhase("resolution")).toBe("endCheck");
    expect(getNextPhase("endCheck")).toBe("discussion");
  });
});

describe("isTimedPhase", () => {
  it("discussion is timed", () => {
    expect(isTimedPhase("discussion")).toBe(true);
  });
  it("lobby is not timed", () => {
    expect(isTimedPhase("lobby")).toBe(false);
  });
});

describe("getDeadlineMs", () => {
  it("uses discussion duration from settings", () => {
    expect(getDeadlineMs("discussion", defaultSettings)).toBe(120_000);
  });
  it("returns undefined for lobby", () => {
    expect(getDeadlineMs("lobby", defaultSettings)).toBeUndefined();
  });
  it("returns null-based duration when configured as null (unlimited)", () => {
    expect(getDeadlineMs("publicVoting", { ...defaultSettings, publicVotingDuration: null })).toBeUndefined();
  });
});

describe("shouldSkipAbilityPhase", () => {
  it("skips when no sheikh and no girl alive", () => {
    const counts: AliveCounts = {
      alivePlayers: 4,
      aliveMafia: 2,
      aliveCitizens: 2,
      hasAliveSheikh: false,
      hasAliveGirl: false,
      hasAliveBoy: true,
    };
    expect(shouldSkipAbilityPhase(counts)).toBe(true);
  });
  it("does not skip when sheikh alive", () => {
    const counts: AliveCounts = {
      alivePlayers: 4,
      aliveMafia: 2,
      aliveCitizens: 2,
      hasAliveSheikh: true,
      hasAliveGirl: false,
      hasAliveBoy: false,
    };
    expect(shouldSkipAbilityPhase(counts)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 3: Implement phase-machine.ts**

```typescript
import type { GamePhase, RoomSettings } from "./types.js";
import type { AliveCounts } from "./win-conditions.js";

const PHASE_ORDER: GamePhase[] = [
  "lobby",
  "cardDistribution",
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
  "endCheck",
];

const PHASE_INDEX = new Map(PHASE_ORDER.map((p, i) => [p, i]));

export function getNextPhase(current: GamePhase): GamePhase {
  if (current === "endCheck") return "discussion"; // loop back
  if (current === "finished") return "finished";
  const idx = PHASE_INDEX.get(current);
  if (idx === undefined) return "finished";
  return PHASE_ORDER[idx + 1] ?? "finished";
}

const TIMED_PHASES: Set<GamePhase> = new Set([
  "discussion",
  "publicVoting",
  "abilityPhase",
  "mafiaVoting",
  "resolution",
]);

export function isTimedPhase(phase: GamePhase): boolean {
  return TIMED_PHASES.has(phase);
}

const DEFAULT_PUBLIC_VOTING_MS = 45_000;
const DEFAULT_ABILITY_PHASE_MS = 30_000;
const DEFAULT_MAFIA_VOTING_MS = 45_000;
const RESOLUTION_MS = 30_000;

export function getDeadlineMs(phase: GamePhase, settings: RoomSettings): number | undefined {
  switch (phase) {
    case "discussion":
      return Math.max(settings.discussionDuration, 5) * 1000;
    case "publicVoting":
      if (settings.publicVotingDuration === null) return undefined;
      return (settings.publicVotingDuration ?? DEFAULT_PUBLIC_VOTING_MS / 1000) * 1000;
    case "abilityPhase":
      if (settings.abilityPhaseDuration === null) return undefined;
      return (settings.abilityPhaseDuration ?? DEFAULT_ABILITY_PHASE_MS / 1000) * 1000;
    case "mafiaVoting":
      if (settings.mafiaVotingDuration === null) return undefined;
      return (settings.mafiaVotingDuration ?? DEFAULT_MAFIA_VOTING_MS / 1000) * 1000;
    case "resolution":
      return RESOLUTION_MS;
    default:
      return undefined;
  }
}

export function shouldSkipAbilityPhase(counts: AliveCounts): boolean {
  return !counts.hasAliveSheikh && !counts.hasAliveGirl;
}
```

- [ ] **Step 4: Run tests, export, commit**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

Add to index.ts: `export * from "./phase-machine.js";`

```bash
git add packages/game-engine/src/phase-machine.ts packages/game-engine/src/phase-machine.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add phase machine — transitions, timers, ability skip"
```

---

### Task 8: Extract Ability Logic

**Files:**
- Create: `packages/game-engine/src/abilities.ts`
- Create: `packages/game-engine/src/abilities.test.ts`
- Reference: `web/convex/abilityPhase.ts`, `web/convex/resolution.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { describe, expect, it } from "vitest";
import {
  canUseAbility,
  isAbilityPhaseComplete,
  checkGirlProtection,
  isBoyRevengeEligible,
} from "./abilities.js";
import type { PlayerState, AbilityAction } from "./types.js";

describe("canUseAbility", () => {
  it("alive sheikh can investigate alive non-self target", () => {
    expect(canUseAbility("sheikh", "p1", "p2", true, true)).toEqual({ allowed: true });
  });
  it("dead player cannot use ability", () => {
    expect(canUseAbility("sheikh", "p1", "p2", false, true).allowed).toBe(false);
  });
  it("cannot target self", () => {
    expect(canUseAbility("sheikh", "p1", "p1", true, true).allowed).toBe(false);
  });
  it("cannot target dead player", () => {
    expect(canUseAbility("sheikh", "p1", "p2", true, false).allowed).toBe(false);
  });
});

describe("isAbilityPhaseComplete", () => {
  it("complete when both sheikh and girl confirmed", () => {
    const actions: AbilityAction[] = [
      { role: "sheikh", actorId: "s", targetId: "t", result: "citizens", confirmed: true },
      { role: "girl", actorId: "g", targetId: "t2", confirmed: true },
    ];
    expect(isAbilityPhaseComplete(actions, true, true)).toBe(true);
  });
  it("complete when no sheikh or girl alive", () => {
    expect(isAbilityPhaseComplete([], false, false)).toBe(true);
  });
  it("incomplete when sheikh alive but no action", () => {
    expect(isAbilityPhaseComplete([], true, false)).toBe(false);
  });
});

describe("checkGirlProtection", () => {
  it("blocks when girl protected the target", () => {
    const action: AbilityAction = { role: "girl", actorId: "g", targetId: "victim", confirmed: true };
    expect(checkGirlProtection("victim", action)).toBe(true);
  });
  it("does not block different target", () => {
    const action: AbilityAction = { role: "girl", actorId: "g", targetId: "other", confirmed: true };
    expect(checkGirlProtection("victim", action)).toBe(false);
  });
  it("does not block when no girl action", () => {
    expect(checkGirlProtection("victim", undefined)).toBe(false);
  });
});

describe("isBoyRevengeEligible", () => {
  it("eligible when boy eliminated this round and alive", () => {
    const boy: PlayerState = { id: "b", role: "boy", isAlive: true, eliminatedAtRound: 2 };
    expect(isBoyRevengeEligible(boy, 2)).toBe(true);
  });
  it("not eligible when eliminated different round", () => {
    const boy: PlayerState = { id: "b", role: "boy", isAlive: true, eliminatedAtRound: 1 };
    expect(isBoyRevengeEligible(boy, 2)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 3: Implement abilities.ts**

```typescript
import type { AbilityAction, ActionRole, Faction, PlayerState } from "./types.js";

export const BOY_REVENGE_MS = 30_000;

export function toFaction(role: PlayerState["role"]): Faction {
  return role === "mafia" ? "mafia" : "citizens";
}

export function canUseAbility(
  role: ActionRole,
  actorId: string,
  targetId: string,
  actorAlive: boolean,
  targetAlive: boolean,
): { allowed: true } | { allowed: false; reason: string } {
  if (!actorAlive) return { allowed: false, reason: "Actor is dead" };
  if (actorId === targetId) return { allowed: false, reason: "Cannot target self" };
  if (!targetAlive) return { allowed: false, reason: "Target is dead" };
  return { allowed: true };
}

export function isAbilityPhaseComplete(
  actions: AbilityAction[],
  hasAliveSheikh: boolean,
  hasAliveGirl: boolean,
): boolean {
  if (!hasAliveSheikh && !hasAliveGirl) return true;

  const sheikhDone = !hasAliveSheikh || actions.some((a) => a.role === "sheikh" && a.confirmed);
  const girlDone = !hasAliveGirl || actions.some((a) => a.role === "girl" && a.confirmed);

  return sheikhDone && girlDone;
}

export function checkGirlProtection(
  targetId: string,
  girlAction: AbilityAction | undefined,
): boolean {
  if (!girlAction) return false;
  return girlAction.targetId === targetId;
}

export function isBoyRevengeEligible(boy: PlayerState, currentRound: number): boolean {
  return boy.role === "boy" && boy.eliminatedAtRound === currentRound && boy.isAlive;
}
```

- [ ] **Step 4: Run tests, export, commit**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

Add to index.ts: `export * from "./abilities.js";`

```bash
git add packages/game-engine/src/abilities.ts packages/game-engine/src/abilities.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add ability logic — sheikh, girl, boy revenge"
```

---

### Task 9: Extract Room Validation & Constants

**Files:**
- Create: `packages/game-engine/src/constants.ts`
- Create: `packages/game-engine/src/room-validation.ts`
- Create: `packages/game-engine/src/room-validation.test.ts`
- Reference: `web/convex/rooms.ts`

- [ ] **Step 1: Write constants.ts**

```typescript
export const MIN_PLAYERS = 4;
export const DEFAULT_MAX_PLAYERS = 12;
export const ABSOLUTE_MAX_PLAYERS = 20;
export const DEFAULT_DISCUSSION_DURATION = 120;
export const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 6;
```

- [ ] **Step 2: Write failing tests for room validation**

```typescript
import { describe, expect, it } from "vitest";
import { generateRoomCode, validateDuration } from "./room-validation.js";
import { ROOM_CODE_LENGTH, ROOM_CODE_CHARS } from "./constants.js";

describe("generateRoomCode", () => {
  it("returns code of correct length", () => {
    expect(generateRoomCode()).toHaveLength(ROOM_CODE_LENGTH);
  });
  it("uses only valid characters", () => {
    const code = generateRoomCode();
    for (const c of code) {
      expect(ROOM_CODE_CHARS).toContain(c);
    }
  });
});

describe("validateDuration", () => {
  it("accepts valid discussion duration", () => {
    expect(() => validateDuration("discussion", 120)).not.toThrow();
  });
  it("rejects too short", () => {
    expect(() => validateDuration("discussion", 3)).toThrow();
  });
  it("rejects too long", () => {
    expect(() => validateDuration("discussion", 700)).toThrow();
  });
});
```

- [ ] **Step 3: Run tests to verify failure**

Run: `cd packages/game-engine && pnpm test`
Expected: FAIL

- [ ] **Step 4: Implement room-validation.ts**

```typescript
import { ROOM_CODE_CHARS, ROOM_CODE_LENGTH } from "./constants.js";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function validateDuration(label: string, duration: number): void {
  const min = label === "discussion" ? 10 : 5;
  const max = 600;
  if (duration < min || duration > max) {
    throw new Error(`${label} duration must be between ${min} and ${max} seconds`);
  }
}
```

- [ ] **Step 5: Run tests, export, commit**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

Add to index.ts:
```typescript
export * from "./constants.js";
export * from "./room-validation.js";
```

```bash
git add packages/game-engine/src/constants.ts packages/game-engine/src/room-validation.ts packages/game-engine/src/room-validation.test.ts packages/game-engine/src/index.ts
git commit -m "feat(engine): add room validation, constants, code generation"
```

---

### Task 10: Refactor Convex to Import from @mafia/engine

**Files:**
- Modify: `web/package.json` — add `@mafia/engine` as workspace dependency
- Modify: `web/convex/lib/gameRules.ts` — re-export from engine
- Modify: `web/convex/stateMachine.ts` — import from engine
- Modify: `web/convex/cardDistribution.ts` — import from engine
- Modify: `web/convex/publicVoting.ts` — import from engine
- Modify: `web/convex/mafiaVoting.ts` — import from engine
- Modify: `web/convex/abilityPhase.ts` — import from engine
- Modify: `web/convex/resolution.ts` — import from engine

- [ ] **Step 1: Add workspace dependency**

Add to `web/package.json` dependencies:
```json
"@mafia/engine": "workspace:*"
```

Run: `pnpm install`

- [ ] **Step 2: Update web/convex/lib/gameRules.ts to re-export**

Replace the implementation with re-exports:

```typescript
export { getAutoMafiaCount, getMaxAllowedMafia, validateMafiaCount } from "@mafia/engine";
```

- [ ] **Step 3: Update remaining Convex files to import pure logic from engine**

For each file, replace inline pure logic with imports from `@mafia/engine`. Keep all DB operations, auth checks, schedulers, and event logging in the Convex files. Only replace the pure computation functions.

Key imports per file:
- `stateMachine.ts`: `getNextPhase`, `isTimedPhase`, `getDeadlineMs`, `shouldSkipAbilityPhase`, `getWinnerFaction`, `getAliveCounts`
- `cardDistribution.ts`: `buildRoleList`, `shuffleArray`
- `publicVoting.ts`: `tallyVotes`, `resolvePublicVoting`, `MAX_PUBLIC_RUNOFF_SUBROUNDS`
- `mafiaVoting.ts`: `resolveMafiaVoting`
- `abilityPhase.ts`: `toFaction`, `isAbilityPhaseComplete`, `canUseAbility`
- `resolution.ts`: `getWinnerFaction`, `isBoyRevengeEligible`, `checkGirlProtection`, `BOY_REVENGE_MS`

- [ ] **Step 4: Verify Convex still works**

Run: `cd web && pnpm typecheck`
Expected: No errors

Run: `cd web && pnpm dev` — verify the game still works manually

- [ ] **Step 5: Verify engine tests still pass**

Run: `cd packages/game-engine && pnpm test`
Expected: All PASS

- [ ] **Step 6: Commit**

```bash
git add web/package.json web/convex/
git commit -m "refactor: convex functions now import pure logic from @mafia/engine"
```

---

### Task 11: Verify Full Integration

- [ ] **Step 1: Run all checks**

```bash
pnpm install
cd packages/game-engine && pnpm test
cd ../.. && cd web && pnpm typecheck && pnpm lint && pnpm build
```

Expected: All pass

- [ ] **Step 2: Manual smoke test**

Start the web app, create a room, start a game, play through one round. Verify all phases work correctly.

- [ ] **Step 3: Final commit if any fixes needed**

```bash
git add -A
git commit -m "chore: plan 1 complete — monorepo + shared game engine"
```
