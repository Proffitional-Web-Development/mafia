/**
 * VoiceProvider — LiveKit voice chat context for Mafia online mode.
 *
 * Uses @livekit/react-native for real WebRTC voice communication.
 * Requires expo-dev-client (custom dev build) — will not work in Expo Go.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAction } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { registerGlobals } from "@livekit/react-native";
import { Room, RoomEvent } from "livekit-client";
import type { Participant } from "livekit-client";

// Register WebRTC globals — must be called before any Room usage
registerGlobals();

// When convex generate runs, replace with: import { api } from "../../convex/_generated/api"
const getVoiceTokenRef = makeFunctionReference<
  "action",
  { gameId: string },
  { token: string; url: string }
>("voice:getVoiceToken");

// ---------------------------------------------------------------------------
// Context types
// ---------------------------------------------------------------------------

export interface VoiceState {
  isConnected: boolean;
  isMuted: boolean;
  activeSpeakers: string[];
  toggleMute: () => void;
  connect: (gameId: string) => Promise<void>;
  disconnect: () => void;
}

const VoiceContext = createContext<VoiceState | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function VoiceProvider({ children }: { children: ReactNode }) {
  const roomRef = useRef(new Room());
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  const getVoiceToken = useAction(getVoiceTokenRef);

  useEffect(() => {
    const room = roomRef.current;

    const handleActiveSpeakers = (speakers: Participant[]) => {
      setActiveSpeakers(speakers.map((s) => s.identity));
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setActiveSpeakers([]);
    };

    room.on(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
    room.on(RoomEvent.Disconnected, handleDisconnected);

    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
      room.off(RoomEvent.Disconnected, handleDisconnected);
      room.disconnect();
    };
  }, []);

  const connect = useCallback(
    async (gameId: string) => {
      try {
        const result = await getVoiceToken({ gameId: gameId as any });
        await roomRef.current.connect(result.url, result.token);
        await roomRef.current.localParticipant.setMicrophoneEnabled(true);
        setIsConnected(true);
        setIsMuted(false);
      } catch (err) {
        console.error("[VoiceProvider] Failed to connect voice:", err);
      }
    },
    [getVoiceToken],
  );

  const disconnect = useCallback(() => {
    roomRef.current.disconnect();
    setIsConnected(false);
    setActiveSpeakers([]);
  }, []);

  const toggleMute = useCallback(async () => {
    const participant = roomRef.current.localParticipant;
    if (!participant) return;
    const newEnabled = participant.isMicrophoneEnabled;
    await participant.setMicrophoneEnabled(!newEnabled);
    setIsMuted(newEnabled);
  }, []);

  return (
    <VoiceContext.Provider
      value={{ isConnected, isMuted, activeSpeakers, toggleMute, connect, disconnect }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoiceContext(): VoiceState {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoiceContext must be used within VoiceProvider");
  return ctx;
}
