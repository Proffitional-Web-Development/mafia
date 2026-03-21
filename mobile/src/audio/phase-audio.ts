import { Audio } from "expo-av";

const PHASE_SOUNDS: Record<string, string> = {
  discussion: "discussion.mp3",
  publicVoting: "publicVoting.mp3",
  abilityPhase: "abilityPhase.mp3",
  mafiaVoting: "mafiaVoting.mp3",
  resolution: "resolution.mp3",
};

const ROUND_END_SOUND = "roundEnd.mp3";

// Base URL for audio files — point to web app's public directory or CDN
const AUDIO_BASE_URL = "https://mafia-game.vercel.app/audio/phases/";

let currentSound: Audio.Sound | null = null;
let audioModeConfigured = false;

async function ensureAudioMode(): Promise<void> {
  if (audioModeConfigured) return;
  await Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
  });
  audioModeConfigured = true;
}

export async function playPhaseCue(phase: string): Promise<void> {
  const file = PHASE_SOUNDS[phase];
  if (!file) return;

  try {
    await ensureAudioMode();

    // Stop any currently playing sound
    if (currentSound) {
      await currentSound.unloadAsync();
      currentSound = null;
    }

    const { sound } = await Audio.Sound.createAsync(
      { uri: AUDIO_BASE_URL + file },
      { shouldPlay: true, volume: 0.7 },
    );
    currentSound = sound;

    // Clean up when done playing
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
        if (currentSound === sound) currentSound = null;
      }
    });
  } catch (err) {
    console.warn("[Audio] Failed to play phase cue:", err);
  }
}

export async function playRoundEndCue(): Promise<void> {
  try {
    await ensureAudioMode();

    if (currentSound) {
      await currentSound.unloadAsync();
      currentSound = null;
    }

    const { sound } = await Audio.Sound.createAsync(
      { uri: AUDIO_BASE_URL + ROUND_END_SOUND },
      { shouldPlay: true, volume: 0.7 },
    );
    currentSound = sound;

    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
        if (currentSound === sound) currentSound = null;
      }
    });
  } catch (err) {
    console.warn("[Audio] Failed to play round end cue:", err);
  }
}

export async function stopAllSounds(): Promise<void> {
  if (currentSound) {
    await currentSound.unloadAsync();
    currentSound = null;
  }
}
