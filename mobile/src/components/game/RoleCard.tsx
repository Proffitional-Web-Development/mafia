import { useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableWithoutFeedback, View } from "react-native";
import type { PlayerRole } from "@mafia/engine";
import { colors, fontSize, spacing } from "../../theme";

export type { PlayerRole };

const ROLE_LABELS: Record<PlayerRole, string> = {
  mafia: "Mafia",
  citizen: "Citizen",
  sheikh: "Sheikh",
  girl: "Girl",
  boy: "Boy",
};

const ROLE_DESCRIPTIONS: Record<PlayerRole, string> = {
  mafia: "Eliminate citizens each night to gain control of the city.",
  citizen: "Vote out the mafia during the day to save the city.",
  sheikh: "Each night, investigate one player to reveal their faction.",
  girl: "Each night, protect one player from elimination.",
  boy: "If eliminated, take one last player with you as revenge.",
};

const ROLE_COLORS: Record<PlayerRole, string> = {
  mafia: colors.mafia,
  citizen: colors.textPrimary,
  sheikh: "#f59e0b",
  girl: "#ec4899",
  boy: "#3b82f6",
};

function getFaction(role: PlayerRole): "mafia" | "citizens" {
  return role === "mafia" ? "mafia" : "citizens";
}

interface Props {
  role: PlayerRole;
  mafiaTeammates?: string[];
  onFlipped?: () => void;
}

export function RoleCard({ role, mafiaTeammates, onFlipped }: Props) {
  const [flipped, setFlipped] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["0deg", "180deg"],
  });
  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["180deg", "360deg"],
  });

  const handleFlip = () => {
    if (flipped) return;
    Animated.spring(flipAnim, {
      toValue: 180,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start(() => {
      setFlipped(true);
      onFlipped?.();
    });
  };

  const faction = getFaction(role);
  const factionColor = faction === "mafia" ? colors.mafia : colors.citizens;
  const roleColor = ROLE_COLORS[role];

  return (
    <TouchableWithoutFeedback onPress={handleFlip} accessibilityLabel="Tap to reveal your role">
      <View style={styles.cardContainer}>
        {/* Front */}
        <Animated.View
          style={[
            styles.card,
            styles.front,
            { transform: [{ rotateY: frontInterpolate }] },
          ]}
        >
          <Text style={styles.questionMark}>?</Text>
          <Text style={styles.tapHint}>Tap to reveal</Text>
        </Animated.View>

        {/* Back */}
        <Animated.View
          style={[
            styles.card,
            styles.back,
            { borderColor: roleColor, transform: [{ rotateY: backInterpolate }] },
          ]}
        >
          <View style={[styles.factionBadge, { backgroundColor: factionColor }]}>
            <Text style={styles.factionText}>{faction.toUpperCase()}</Text>
          </View>
          <Text style={[styles.roleName, { color: roleColor }]}>
            {ROLE_LABELS[role]}
          </Text>
          <Text style={styles.roleDesc}>{ROLE_DESCRIPTIONS[role]}</Text>

          {role === "mafia" && mafiaTeammates && mafiaTeammates.length > 0 && (
            <View style={styles.teammatesSection}>
              <Text style={styles.teammatesHeader}>Your Team:</Text>
              {mafiaTeammates.map((name) => (
                <Text key={name} style={styles.teammateName}>
                  • {name}
                </Text>
              ))}
            </View>
          )}
        </Animated.View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: 240,
    height: 340,
  },
  card: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 20,
    backfaceVisibility: "hidden",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    borderWidth: 2,
  },
  front: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  back: {
    backgroundColor: colors.surface,
  },
  questionMark: {
    fontSize: 80,
    color: colors.textMuted,
    fontWeight: "700",
  },
  tapHint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: spacing.md,
  },
  factionBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    marginBottom: spacing.md,
  },
  factionText: {
    color: colors.textPrimary,
    fontSize: fontSize.xs,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  roleName: {
    fontSize: fontSize.xxl,
    fontWeight: "800",
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  roleDesc: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    textAlign: "center",
    lineHeight: 20,
  },
  teammatesSection: {
    marginTop: spacing.md,
    width: "100%",
    backgroundColor: "rgba(236,19,19,0.1)",
    borderRadius: 10,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(236,19,19,0.3)",
  },
  teammatesHeader: {
    color: colors.mafia,
    fontSize: fontSize.xs,
    fontWeight: "700",
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  teammateName: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
});
