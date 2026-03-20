import { FlatList, View, Text, StyleSheet } from "react-native";
import { colors, spacing, fontSize } from "../theme";
import { PlayerAvatar } from "./PlayerAvatar";

export interface PlayerInfo {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  isOwner: boolean;
  isAlive?: boolean;
  joinedAt: number;
}

interface Props {
  players: PlayerInfo[];
  currentUserId?: string;
}

function PlayerRow({
  player,
  isCurrentUser,
}: {
  player: PlayerInfo;
  isCurrentUser: boolean;
}) {
  return (
    <View style={styles.row}>
      <PlayerAvatar
        name={player.username}
        avatarUrl={player.avatarUrl}
        size={44}
        isAlive={player.isAlive ?? true}
      />
      <View style={styles.nameContainer}>
        <Text style={styles.name} numberOfLines={1}>
          {player.username}
          {isCurrentUser && (
            <Text style={styles.youLabel}> (you)</Text>
          )}
        </Text>
        {player.isOwner && (
          <View style={styles.ownerBadge}>
            <Text style={styles.ownerBadgeText}>Owner</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function PlayerList({ players, currentUserId }: Props) {
  return (
    <FlatList
      data={players}
      keyExtractor={(p) => p.userId}
      renderItem={({ item }) => (
        <PlayerRow
          player={item}
          isCurrentUser={item.userId === currentUserId}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      scrollEnabled={false}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    gap: spacing.md,
    minHeight: 56,
  },
  nameContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  name: {
    color: colors.textPrimary,
    fontSize: fontSize.md,
    fontWeight: "500",
  },
  youLabel: {
    color: colors.textSecondary,
    fontWeight: "400",
    fontSize: fontSize.sm,
  },
  ownerBadge: {
    backgroundColor: "rgba(131, 17, 212, 0.3)",
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  ownerBadgeText: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  separator: {
    height: 1,
    backgroundColor: colors.frostedBorder,
    marginLeft: 44 + spacing.md,
  },
});
