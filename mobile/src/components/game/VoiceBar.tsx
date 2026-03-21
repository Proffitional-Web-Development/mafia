/**
 * VoiceBar — fixed bottom bar for voice controls during online game.
 * Shows mic toggle, speaker toggle, active speaker names, and a
 * "Voice Off" banner when the room owner has disabled voice.
 */

import { useRef } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useVoice } from "../../voice/useVoice";
import { colors, spacing } from "../../theme";

interface VoiceBarProps {
  voiceEnabled?: boolean;
}

function MicIcon({ muted }: { muted: boolean }) {
  // Simple text-based icon placeholder until vector icons are added
  return (
    <Text style={{ fontSize: 18, color: muted ? colors.error : colors.textPrimary }}>
      {muted ? "🔇" : "🎤"}
    </Text>
  );
}

function SpeakerIcon({ active }: { active: boolean }) {
  return (
    <Text style={{ fontSize: 18, color: active ? colors.primary : colors.textSecondary }}>
      {active ? "🔊" : "🔈"}
    </Text>
  );
}

export function VoiceBar({ voiceEnabled = true }: VoiceBarProps) {
  const { isConnected, isMuted, activeSpeakers, toggleMute } = useVoice();
  const speakerActive = useRef(true);

  if (!voiceEnabled) {
    return (
      <View style={styles.disabledBanner}>
        <Text style={styles.disabledText}>🚫 Voice Disabled by Host</Text>
      </View>
    );
  }

  if (!isConnected) return null;

  return (
    <View style={styles.container}>
      {/* Mic toggle */}
      <TouchableOpacity style={styles.iconButton} onPress={toggleMute} accessibilityLabel="Toggle microphone">
        <MicIcon muted={isMuted} />
      </TouchableOpacity>

      {/* Speaker indicator / active speakers list */}
      <View style={styles.speakersContainer}>
        {activeSpeakers.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {activeSpeakers.map((name) => (
              <View key={name} style={styles.speakerChip}>
                <Text style={styles.speakerName}>{name}</Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.silenceText}>No one speaking</Text>
        )}
      </View>

      {/* Speaker icon (decorative — future: toggles local audio output) */}
      <SpeakerIcon active={activeSpeakers.length > 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.frostedBg,
    borderTopWidth: 1,
    borderTopColor: colors.frostedBorder,
    gap: spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
  },
  speakersContainer: {
    flex: 1,
    height: 36,
    justifyContent: "center",
  },
  speakerChip: {
    backgroundColor: colors.primary + "33",
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary + "66",
  },
  speakerName: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: "600",
  },
  silenceText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  disabledBanner: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.error + "22",
    borderTopWidth: 1,
    borderTopColor: colors.error + "44",
    alignItems: "center",
  },
  disabledText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: "600",
  },
});
