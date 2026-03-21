import { useVoiceContext } from "./VoiceProvider";

/**
 * Hook to consume voice chat state and controls.
 * Must be rendered within a VoiceProvider.
 */
export function useVoice() {
  return useVoiceContext();
}
