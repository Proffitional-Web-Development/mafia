import { View } from "react-native";
import type { PlayerRole } from "../RoleCard";
import { SheikhAbility } from "./SheikhAbility";
import { GirlAbility } from "./GirlAbility";
import { WaitingView } from "./WaitingView";
import type { PlayerData } from "../PlayerCircle";

interface InvestigationRecord {
  playerId: string;
  playerName: string;
  faction: "mafia" | "citizens";
  round: number;
}

interface Props {
  myRole: PlayerRole;
  alivePlayers: PlayerData[];
  myPlayerId: string;
  investigationHistory?: InvestigationRecord[];
  onInvestigate: (targetId: string) => Promise<"mafia" | "citizens">;
  onProtect: (targetId: string) => void;
}

export function AbilityPhase({
  myRole,
  alivePlayers,
  myPlayerId,
  investigationHistory,
  onInvestigate,
  onProtect,
}: Props) {
  if (myRole === "sheikh") {
    const targets = alivePlayers.filter((p) => p.id !== myPlayerId);
    return (
      <SheikhAbility
        players={targets}
        history={investigationHistory}
        onInvestigate={onInvestigate}
      />
    );
  }

  if (myRole === "girl") {
    return <GirlAbility players={alivePlayers} onProtect={onProtect} />;
  }

  return <WaitingView message="Waiting for special roles to act..." />;
}
