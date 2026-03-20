import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerAvatar } from "../../PlayerAvatar";
import { BoyRevenge } from "./BoyRevenge";
import type { PlayerData } from "../PlayerCircle";
import type { PlayerRole } from "../RoleCard";

const ROLE_COLORS: Record<PlayerRole, string> = {
  mafia: colors.mafia,
  citizen: colors.textPrimary,
  sheikh: "#f59e0b",
  girl: "#ec4899",
  boy: "#3b82f6",
};

interface EliminatedPlayer {
  id: string;
  name: string;
  avatarUrl?: string | null;
  role: PlayerRole;
}

interface Props {
  eliminated: EliminatedPlayer | null;
  isBoyEliminated?: boolean;
  boyPlayer?: EliminatedPlayer | null;
  alivePlayers?: PlayerData[];
  myPlayerId?: string;
  onBoyRevenge?: (targetId: string) => void;
  onSkipRevenge?: () => void;
  boyRevengeDeadline?: number | null;
}

export function ResolutionPhase({
  eliminated,
  isBoyEliminated,
  boyPlayer,
  alivePlayers = [],
  myPlayerId,
  onBoyRevenge,
  onSkipRevenge,
  boyRevengeDeadline,
}: Props) {
  const isMe = myPlayerId != null && boyPlayer?.id === myPlayerId;

  return (
    <View style={styles.container}>
      {eliminated ? (
        <View style={styles.announcementCard}>
          <Text style={styles.dramaticLabel}>ELIMINATED</Text>
          <View style={styles.avatarWrapper}>
            <PlayerAvatar
              name={eliminated.name}
              avatarUrl={eliminated.avatarUrl}
              size={80}
              isAlive={false}
            />
          </View>
          <Text style={styles.eliminatedName}>{eliminated.name}</Text>
          <Text style={styles.eliminatedSub}>has been eliminated</Text>
          <View style={[styles.roleBadge, { backgroundColor: ROLE_COLORS[eliminated.role] + "22", borderColor: ROLE_COLORS[eliminated.role] }]}>
            <Text style={[styles.roleText, { color: ROLE_COLORS[eliminated.role] }]}>
              {eliminated.role.toUpperCase()}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.noEliminationCard}>
          <Text style={styles.noEliminationIcon}>🕊</Text>
          <Text style={styles.noEliminationText}>No one was eliminated</Text>
        </View>
      )}

      {isBoyEliminated && isMe && onBoyRevenge && onSkipRevenge && (
        <View style={styles.revengeArea}>
          <BoyRevenge
            players={alivePlayers.filter((p) => p.id !== myPlayerId)}
            onRevenge={onBoyRevenge}
            onSkipRevenge={onSkipRevenge}
            deadline={boyRevengeDeadline}
          />
        </View>
      )}

      {isBoyEliminated && !isMe && (
        <View style={styles.boyRevengeNotice}>
          <Text style={styles.boyRevengeText}>⚔️ The Boy is choosing their revenge target...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
  announcementCard: {
    backgroundColor: "rgba(249,115,22,0.08)",
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    borderRadius: 20,
    alignItems: "center",
    padding: spacing.xl,
  },
  dramaticLabel: {
    color: "#f97316",
    fontSize: fontSize.sm,
    fontWeight: "800",
    letterSpacing: 3,
    marginBottom: spacing.md,
  },
  avatarWrapper: {
    marginBottom: spacing.md,
  },
  eliminatedName: {
    color: colors.textPrimary,
    fontSize: fontSize.xl,
    fontWeight: "800",
  },
  eliminatedSub: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  roleBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  roleText: {
    fontSize: fontSize.xs,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  noEliminationCard: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.frostedBorder,
    borderRadius: 20,
    alignItems: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  noEliminationIcon: {
    fontSize: 48,
  },
  noEliminationText: {
    color: colors.textSecondary,
    fontSize: fontSize.lg,
    fontWeight: "700",
  },
  revengeArea: {
    flex: 1,
    marginTop: spacing.lg,
  },
  boyRevengeNotice: {
    marginTop: spacing.md,
    backgroundColor: "rgba(59,130,246,0.1)",
    borderWidth: 1,
    borderColor: "rgba(59,130,246,0.3)",
    borderRadius: 12,
    padding: spacing.md,
    alignItems: "center",
  },
  boyRevengeText: {
    color: "#3b82f6",
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
});
