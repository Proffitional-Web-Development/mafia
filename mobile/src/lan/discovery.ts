import Zeroconf from "react-native-zeroconf";

// Single shared instance — avoids multiple DeviceEventEmitter registrations
const zeroconf = new Zeroconf();

const SERVICE_TYPE = "mafia";
const PROTOCOL = "tcp";
const DOMAIN = "local.";

export interface DiscoveredHost {
  name: string;
  ip: string;
  port: number;
  roomCode: string;
}

/**
 * Publish this device as a Mafia game host via mDNS.
 * Returns a cleanup function to unpublish the service.
 *
 * @param name      Human-readable service name (e.g. display name or device name)
 * @param port      TCP port the game server is listening on
 * @param roomCode  Room code to include in the TXT record
 */
export function publishService(name: string, port: number, roomCode: string): () => void {
  try {
    zeroconf.publishService(SERVICE_TYPE, PROTOCOL, DOMAIN, name, port, { roomCode });
  } catch (err) {
    console.warn("[LAN Discovery] Failed to publish service:", err);
  }

  return () => {
    try {
      zeroconf.unpublishService(name);
    } catch {
      // ignore cleanup errors
    }
  };
}

/**
 * Start mDNS/Zeroconf discovery for LAN Mafia game hosts.
 * Returns a cleanup function to stop discovery.
 */
export function startDiscovery(
  onFound: (host: DiscoveredHost) => void,
  onLost: (name: string) => void,
): () => void {
  const handleResolved = (service: any) => {
    const roomCode: string | undefined = service.txt?.roomCode;
    if (!roomCode) return;

    const ip: string =
      service.host ?? service.addresses?.[0] ?? "";

    onFound({
      name: service.name,
      ip,
      port: service.port,
      roomCode,
    });
  };

  const handleRemove = (name: string) => {
    onLost(name);
  };

  zeroconf.on("resolved", handleResolved);
  zeroconf.on("remove", handleRemove);

  try {
    zeroconf.scan(SERVICE_TYPE, PROTOCOL, DOMAIN);
  } catch (err) {
    console.warn("[LAN Discovery] Failed to start scan:", err);
  }

  return () => {
    zeroconf.removeListener("resolved", handleResolved);
    zeroconf.removeListener("remove", handleRemove);
    try {
      zeroconf.stop();
    } catch {
      // ignore cleanup errors
    }
  };
}
