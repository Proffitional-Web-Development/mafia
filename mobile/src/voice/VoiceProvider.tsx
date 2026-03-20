/**
 * VoiceProvider — LiveKit voice chat context for Mafia online mode.
 *
 * NOTE: @livekit/react-native is a native module that requires expo-dev-client
 * and cannot be installed in Expo Go. This provider uses a stub implementation
 * so the UI can be built and tested without the native module. When
 * @livekit/react-native is installed and the app is built with expo-dev-client,
 * replace the stub section below with the real LiveKit imports.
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

// When convex generate runs, replace with: import { api } from "../../convex/_generated/api"
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getVoiceTokenRef = makeFunctionReference<"action", { gameId: string }, { token: string; url: string }>("voice:getVoiceToken");

// ---------------------------------------------------------------------------
// Stub types — replace with real @livekit/react-native types when installed
// ---------------------------------------------------------------------------

interface StubParticipant {
  identity: string;
  isMicrophoneEnabled: boolean;
  setMicrophoneEnabled: (enabled: boolean) => void;
}

interface StubRoom {
  localParticipant: StubParticipant | null;
  connect: (url: string, token: string) => Promise<void>;
  disconnect: () => void;
  on: (event: string, handler: (...args: unknown[]) => void) => void;
  off: (event: string, handler: (...args: unknown[]) => void) => void;
}

function createStubRoom(): StubRoom {
  const listeners: Record<string, ((...args: unknown[]) => void)[]> = {};
  let micEnabled = true;

  const room: StubRoom = {
    localParticipant: null,
    connect: async (url: string, token: string) => {
      console.warn("[VoiceProvider] LiveKit stub: connect called", { url });
      room.localParticipant = {
        identity: "stub",
        get isMicrophoneEnabled() {
          return micEnabled;
        },
        setMicrophoneEnabled: (enabled: boolean) => {
          micEnabled = enabled;
        },
      };
    },
    disconnect: () => {
      console.warn("[VoiceProvider] LiveKit stub: disconnect called");
      room.localParticipant = null;
    },
    on: (event, handler) => {
      listeners[event] = listeners[event] ?? [];
      listeners[event].push(handler);
    },
    off: (event, handler) => {
      listeners[event] = (listeners[event] ?? []).filter((h) => h !== handler);
    },
  };

  return room;
}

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
  const roomRef = useRef<StubRoom>(createStubRoom());
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  const getVoiceToken = useAction(getVoiceTokenRef);

  useEffect(() => {
    const room = roomRef.current;

    const handleActiveSpeakers = (speakers: unknown[]) => {
      setActiveSpeakers(
        speakers
          .filter(
            (s): s is { identity: string } =>
              typeof s === "object" && s !== null && "identity" in s,
          )
          .map((s) => s.identity),
      );
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setActiveSpeakers([]);
    };

    room.on("ActiveSpeakersChanged", handleActiveSpeakers);
    room.on("Disconnected", handleDisconnected);

    return () => {
      room.off("ActiveSpeakersChanged", handleActiveSpeakers);
      room.off("Disconnected", handleDisconnected);
      room.disconnect();
    };
  }, []);

  const connect = useCallback(
    async (gameId: string) => {
      try {
        const result = await getVoiceToken({ gameId: gameId as any });
        await roomRef.current.connect(result.url, result.token);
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

  const toggleMute = useCallback(() => {
    const participant = roomRef.current.localParticipant;
    if (!participant) return;
    const newEnabled = !participant.isMicrophoneEnabled;
    participant.setMicrophoneEnabled(newEnabled);
    setIsMuted(!newEnabled);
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
