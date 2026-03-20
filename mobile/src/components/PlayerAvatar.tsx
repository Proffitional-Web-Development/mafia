import { View, Text, Image, StyleSheet } from "react-native";
import { colors } from "../theme";

interface Props {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  isAlive?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function PlayerAvatar({ name, avatarUrl, size = 48, isAlive = true }: Props) {
  const borderRadius = size / 2;
  const fontSize = Math.max(12, Math.floor(size * 0.36));

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          opacity: isAlive ? 1 : 0.35,
        },
      ]}
    >
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: size, height: size, borderRadius }}
          accessibilityLabel={`${name}'s avatar`}
        />
      ) : (
        <View
          style={[
            styles.initials,
            { width: size, height: size, borderRadius },
          ]}
        >
          <Text style={[styles.initialsText, { fontSize }]}>
            {getInitials(name)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 2,
    borderColor: colors.border,
    overflow: "hidden",
  },
  initials: {
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
});
