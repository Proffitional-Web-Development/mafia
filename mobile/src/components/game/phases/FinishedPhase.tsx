import { FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fontSize, spacing } from "../../../theme";
import { PlayerAvatar } from "../../PlayerAvatar";
import type { PlayerRole } from "../RoleCard";

const ROLE_COLORS: Record<PlayerRole, string> = {
  mafia: colors.mafia,
  citizen: colors.textPrimary,
  sheikh: "#f59e0b",
  girl: "#ec4899",
  boy: "#3b82f6",
};

export interface PlayerResult {
  id: string;
  name: string;
  avatarUrl?: string | null;
  role: PlayerRole;
  isAlive: boolean;
}

interface Props {
  winnerFaction: "mafia" | "citizens";
  players: PlayerResult[];
  onPlayAgain: () => void;
  onLeave: () => void;
}

export function FinishedPhase({ winnerFaction, players, onPlayAgain, onLeave }: Props) {
  const isMafiaWin = winnerFaction === "mafia";
  const winColor = isMafiaWin ? colors.mafia : colors.citizens;
  const winText = isMafiaWin ? "MAFIA WINS!" : "CITIZENS WIN!";
  const winEmoji = isMafiaWin ? "🔴" : "🟣";

  return (
    <View style={styles.container}>
      <View style={[styles.winnerBanner, { borderColor: winColor, backgroundColor: winColor + "15" }]}>
        <Text style={styles.winEmoji}>{winEmoji}</Text>
        <Text style={[styles.winnerText, { color: winColor }]}>{winText}</Text>
      </View>

      <Text style={styles.revealHeader}>Role Reveal</Text>

      <FlatList
        data={players}
        keyExtractor={(p) => p.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={[styles.playerRow, !item.isAlive && styles.playerRowDead]}>
            <PlayerAvatar name={item.name} avatarUrl={item.avatarUrl} size={40} isAlive={item.isAlive} />
            <Text style={[styles.playerName, !item.isAlive && styles.playerNameDead]} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: ROLE_COLORS[item.role] + "22", borderColor: ROLE_COLORS[item.role] }]}>
              <Text style={[styles.roleText, { color: ROLE_COLORS[item.role] }]}>
                {item.role.toUpperCase()}
              </Text>
            </View>
            {!item.isAlive && <Text style={styles.deadIcon}>💀</Text>}
          </View>
        )}
      />

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.button, styles.playAgainButton]} onPress={onPlayAgain} activeOpacity={0.8}>
          <Text style={styles.playAgainText}>Play Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.leaveButton]} onPress={onLeave} activeOpacity={0.8}>
          <Text style={styles.leaveText}>Leave</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  winnerBanner: {
    borderWidth: 2,
    borderRadius: 20,
    paddingVertical: spacing.lg,
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  winEmoji: {
    fontSize: 40,
  },
  winnerText: {
    fontSize: fontSize.xxl,
    fontWeight: "900",
    letterSpacing: 1,
  },
  revealHeader: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: spacing.xs,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  playerRowDead: {
    opacity: 0.55,
  },
  playerName: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: fontSize.sm,
    fontWeight: "600",
  },
  playerNameDead: {
    textDecorationLine: "line-through",
    color: colors.textMuted,
  },
  roleBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  roleText: {
    fontSize: fontSize.xs,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  deadIcon: {
    fontSize: 16,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  button: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: spacing.md,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  playAgainButton: {
    backgroundColor: colors.primary,
  },
  playAgainText: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "700",
  },
  leaveButton: {
    backgroundColor: colors.frostedBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  leaveText: {
    color: colors.textSecondary,
    fontSize: fontSize.md,
    fontWeight: "600",
  },
});
