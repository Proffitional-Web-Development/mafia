import { View } from "react-native";
import type { GamePhase } from "@mafia/engine";
import type { PlayerRole } from "./RoleCard";
import type { PlayerData } from "./PlayerCircle";
import type { VoteCandidate } from "./VoteGrid";
import type { PlayerResult } from "./phases/FinishedPhase";

import { CardDistributionPhase } from "./phases/CardDistributionPhase";
import { DiscussionPhase } from "./phases/DiscussionPhase";
import { PublicVotingPhase } from "./phases/PublicVotingPhase";
import { AbilityPhase } from "./phases/AbilityPhase";
import { MafiaVotingPhase } from "./phases/MafiaVotingPhase";
import { ResolutionPhase } from "./phases/ResolutionPhase";
import { FinishedPhase } from "./phases/FinishedPhase";
import { WaitingView } from "./phases/WaitingView";

interface InvestigationRecord {
  playerId: string;
  playerName: string;
  faction: "mafia" | "citizens";
  round: number;
}

interface EliminatedPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  role: PlayerRole;
}

export interface PhaseRouterProps {
  phase: GamePhase;
  deadline?: number | null;
  round?: number;

  // identity
  myPlayerId: string;
  myRole: PlayerRole;
  isMafia: boolean;
  isOwner: boolean;

  // players
  allPlayers: PlayerData[];
  alivePlayers: PlayerData[];
  voteCandidates: VoteCandidate[];
  mafiaVoteCandidates: VoteCandidate[];

  // card distribution
  mafiaTeammates?: string[];
  onReady: () => void;

  // discussion
  onSkipDiscussion?: () => void;

  // public voting
  isRunoff?: boolean;
  tiedCandidates?: VoteCandidate[];
  existingVoteId?: string | null;
  existingSkip?: boolean;
  onPublicVote: (targetId: string | null, isSkip: boolean) => void;
  onConfirmPublicResults?: () => void;

  // ability
  investigationHistory?: InvestigationRecord[];
  onInvestigate: (targetId: string) => Promise<"mafia" | "citizens">;
  onProtect: (targetId: string) => void;

  // mafia voting
  existingMafiaVoteId?: string | null;
  existingMafiaSkip?: boolean;
  onMafiaVote: (targetId: string | null, isSkip: boolean) => void;

  // resolution
  eliminated?: EliminatedPlayer | null;
  isBoyEliminated?: boolean;
  boyPlayer?: EliminatedPlayer | null;
  onBoyRevenge?: (targetId: string) => void;
  onSkipRevenge?: () => void;
  boyRevengeDeadline?: number | null;

  // finished
  playerResults?: PlayerResult[];
  winnerFaction?: "mafia" | "citizens";
  onPlayAgain: () => void;
  onLeave: () => void;
}

export function PhaseRouter(props: PhaseRouterProps) {
  const {
    phase,
    deadline,
    myPlayerId,
    myRole,
    isMafia,
    isOwner,
    allPlayers,
    alivePlayers,
    voteCandidates,
    mafiaVoteCandidates,
    mafiaTeammates,
    onReady,
    onSkipDiscussion,
    isRunoff,
    tiedCandidates,
    existingVoteId,
    existingSkip,
    onPublicVote,
    onConfirmPublicResults,
    investigationHistory,
    onInvestigate,
    onProtect,
    existingMafiaVoteId,
    existingMafiaSkip,
    onMafiaVote,
    eliminated,
    isBoyEliminated,
    boyPlayer,
    onBoyRevenge,
    onSkipRevenge,
    boyRevengeDeadline,
    playerResults,
    winnerFaction,
    onPlayAgain,
    onLeave,
  } = props;

  switch (phase) {
    case "cardDistribution":
      return (
        <CardDistributionPhase
          role={myRole}
          mafiaTeammates={mafiaTeammates}
          onReady={onReady}
        />
      );

    case "discussion":
      return (
        <DiscussionPhase
          players={allPlayers}
          deadline={deadline}
          isOwner={isOwner}
          onSkipDiscussion={onSkipDiscussion}
        />
      );

    case "publicVoting":
      return (
        <PublicVotingPhase
          candidates={isRunoff && tiedCandidates ? tiedCandidates : voteCandidates}
          deadline={deadline}
          isOwner={isOwner}
          isRunoff={isRunoff}
          onConfirmVote={onPublicVote}
          onConfirmResults={onConfirmPublicResults}
          existingVoteId={existingVoteId}
          existingSkip={existingSkip}
        />
      );

    case "abilityPhase":
      return (
        <AbilityPhase
          myRole={myRole}
          alivePlayers={alivePlayers}
          myPlayerId={myPlayerId}
          investigationHistory={investigationHistory}
          onInvestigate={onInvestigate}
          onProtect={onProtect}
        />
      );

    case "mafiaVoting":
      return (
        <MafiaVotingPhase
          isMafia={isMafia}
          candidates={mafiaVoteCandidates}
          deadline={deadline}
          onVote={onMafiaVote}
          existingVoteId={existingMafiaVoteId}
          existingSkip={existingMafiaSkip}
        />
      );

    case "resolution":
      return (
        <ResolutionPhase
          eliminated={eliminated ?? null}
          isBoyEliminated={isBoyEliminated}
          boyPlayer={boyPlayer}
          alivePlayers={alivePlayers}
          myPlayerId={myPlayerId}
          onBoyRevenge={onBoyRevenge}
          onSkipRevenge={onSkipRevenge}
          boyRevengeDeadline={boyRevengeDeadline}
        />
      );

    case "finished":
      return (
        <FinishedPhase
          winnerFaction={winnerFaction ?? "citizens"}
          players={playerResults ?? []}
          onPlayAgain={onPlayAgain}
          onLeave={onLeave}
        />
      );

    case "lobby":
    case "endCheck":
    default:
      return <WaitingView message="Preparing next phase..." />;
  }
}
