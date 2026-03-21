export const MAX_PUBLIC_RUNOFF_SUBROUNDS = 1;

export function tallyVotes(votes: { targetId?: string }[]): Map<string, number> {
  const tally = new Map<string, number>();
  for (const vote of votes) {
    if (vote.targetId) {
      tally.set(vote.targetId, (tally.get(vote.targetId) ?? 0) + 1);
    }
  }
  return tally;
}

export interface PublicVotingResult {
  eliminated: string | null;
  noElimination: boolean;
  runoffCandidates?: string[];
  runoffStarted: boolean;
}

export function resolvePublicVoting(
  votes: { targetId?: string; isSkip?: boolean }[],
  subRound: number,
): PublicVotingResult {
  const tally = new Map<string, number>();
  let skipCount = 0;

  for (const vote of votes) {
    if (vote.isSkip) {
      skipCount++;
    } else if (vote.targetId) {
      tally.set(vote.targetId, (tally.get(vote.targetId) ?? 0) + 1);
    }
  }

  const entries = [...tally.entries()];

  if (entries.length === 0) {
    return { eliminated: null, noElimination: true, runoffStarted: false };
  }

  const maxVotes = Math.max(...entries.map(([, c]) => c));
  const topCandidates = entries.filter(([, c]) => c === maxVotes);

  if (topCandidates.length > 1) {
    if (subRound < MAX_PUBLIC_RUNOFF_SUBROUNDS) {
      return {
        eliminated: null,
        noElimination: false,
        runoffStarted: true,
        runoffCandidates: topCandidates.map(([id]) => id),
      };
    }
    return { eliminated: null, noElimination: true, runoffStarted: false };
  }

  if (skipCount >= maxVotes) {
    return { eliminated: null, noElimination: true, runoffStarted: false };
  }

  return {
    eliminated: topCandidates[0][0],
    noElimination: false,
    runoffStarted: false,
  };
}

export interface MafiaVotingResult {
  eliminated: string | null;
  wasRandomTieBreak: boolean;
  tiedPlayerIds: string[];
}

export function resolveMafiaVoting(
  votes: { targetId?: string }[],
): MafiaVotingResult {
  const tally = new Map<string, number>();
  for (const vote of votes) {
    if (vote.targetId) {
      tally.set(vote.targetId, (tally.get(vote.targetId) ?? 0) + 1);
    }
  }

  const entries = [...tally.entries()];

  if (entries.length === 0) {
    return { eliminated: null, wasRandomTieBreak: false, tiedPlayerIds: [] };
  }

  const maxVotes = Math.max(...entries.map(([, c]) => c));
  const top = entries.filter(([, c]) => c === maxVotes);

  if (top.length > 1) {
    const tiedPlayerIds = top.map(([id]) => id);
    const randomIndex = Math.floor(Math.random() * top.length);
    return {
      eliminated: top[randomIndex][0],
      wasRandomTieBreak: true,
      tiedPlayerIds,
    };
  }

  return {
    eliminated: top[0][0],
    wasRandomTieBreak: false,
    tiedPlayerIds: [],
  };
}
