import { useEffect, useRef } from "react";
import { playPhaseCue, playRoundEndCue, stopAllSounds } from "./phase-audio";

/**
 * Hook that plays phase transition sounds when the game phase changes.
 * Pass the current phase and round — it plays a cue on each phase change
 * and a round-end cue when the round increments.
 */
export function usePhaseSounds(
  phase: string | undefined,
  round: number | undefined,
  enabled: boolean,
): void {
  const prevPhase = useRef(phase);
  const prevRound = useRef(round);

  useEffect(() => {
    if (!enabled || !phase) return;

    if (prevPhase.current !== phase) {
      playPhaseCue(phase);
    }

    if (
      prevRound.current !== undefined &&
      round !== undefined &&
      prevRound.current < round
    ) {
      playRoundEndCue();
    }

    prevPhase.current = phase;
    prevRound.current = round;
  }, [phase, round, enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllSounds();
    };
  }, []);
}
