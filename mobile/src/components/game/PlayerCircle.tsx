import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PlayerAvatar } from "../PlayerAvatar";
import { colors, fontSize, spacing } from "../../theme";

export interface PlayerData {
  id: string;
  name: string;
  avatarUrl?: string | null;
  isAlive: boolean;
  isCurrentPlayer?: boolean;
}

interface Props {
  players: PlayerData[];
  onPlayerPress?: (playerId: string) => void;
  selectedPlayerId?: string | null;
  columns?: number;
}

function getColumns(count: number, override?: number): number {
  if (override) return override;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  return 4;
}

export function PlayerCircle({ players, onPlayerPress, selectedPlayerId, columns }: Props) {
  const cols = getColumns(players.length, columns);

  return (
    <View style={styles.grid}>
      {players.map((player) => {
        const isSelected = selectedPlayerId === player.id;
        return (
          <TouchableOpacity
            key={player.id}
            style={[
              styles.playerCell,
              { width: `${Math.floor(100 / cols)}%` as any },
              isSelected && styles.selectedCell,
            ]}
            onPress={() => onPlayerPress?.(player.id)}
            disabled={!onPlayerPress}
            activeOpacity={0.7}
            accessibilityLabel={player.name}
          >
            <View style={styles.avatarWrapper}>
              <PlayerAvatar
                name={player.name}
                avatarUrl={player.avatarUrl}
                size={52}
                isAlive={player.isAlive}
              />
              {!player.isAlive && (
                <View style={styles.skullOverlay}>
                  <Text style={styles.skullEmoji}>💀</Text>
                </View>
              )}
              {player.isCurrentPlayer && (
                <View style={styles.youBadge}>
                  <Text style={styles.youText}>YOU</Text>
                </View>
              )}
            </View>
            <Text
              style={[styles.name, !player.isAlive && styles.nameDead]}
              numberOfLines={1}
            >
              {player.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: spacing.sm,
  },
  playerCell: {
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: 12,
    minHeight: 44,
  },
  selectedCell: {
    backgroundColor: "rgba(131,17,212,0.2)",
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  avatarWrapper: {
    position: "relative",
    marginBottom: spacing.xs,
  },
  skullOverlay: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: colors.bg,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  skullEmoji: {
    fontSize: 12,
  },
  youBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  youText: {
    color: colors.textPrimary,
    fontSize: 8,
    fontWeight: "800",
  },
  name: {
    color: colors.textPrimary,
    fontSize: fontSize.xs,
    textAlign: "center",
    maxWidth: 72,
  },
  nameDead: {
    color: colors.textMuted,
    textDecorationLine: "line-through",
  },
});
