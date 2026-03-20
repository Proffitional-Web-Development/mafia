// NOTE: react-native-zeroconf requires native modules.
// This is a stub that will be filled when building with expo-dev-client.

export interface DiscoveredHost {
  name: string;
  ip: string;
  port: number;
  roomCode: string;
}

/**
 * Start mDNS/Zeroconf discovery for LAN Mafia game hosts.
 * Returns a cleanup function to stop discovery.
 *
 * TODO: Implement using react-native-zeroconf once native build is available.
 */
export function startDiscovery(
  onFound: (host: DiscoveredHost) => void,
  onLost: (name: string) => void,
): () => void {
  console.warn("[LAN Discovery] startDiscovery requires react-native-zeroconf native module");
  // Return cleanup function
  return () => {};
}

/**
 * Publish this device as a Mafia game host via mDNS.
 * Returns a cleanup function to unpublish the service.
 *
 * TODO: Implement using react-native-zeroconf once native build is available.
 */
export function publishService(name: string, port: number, roomCode: string): () => void {
  console.warn("[LAN Discovery] publishService requires react-native-zeroconf native module");
  return () => {};
}
