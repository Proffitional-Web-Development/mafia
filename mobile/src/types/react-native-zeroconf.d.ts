declare module "react-native-zeroconf" {
  import { EventEmitter } from "events";

  export interface ZeroconfService {
    name: string;
    /** Resolved host (iOS/DNSSD) */
    host?: string;
    /** Resolved IP addresses (NSD) */
    addresses?: string[];
    port: number;
    txt?: Record<string, string>;
  }

  export const ImplType: {
    NSD: "NSD";
    DNSSD: "DNSSD";
  };

  export default class Zeroconf extends EventEmitter {
    constructor();

    /** Scan for services of the given type */
    scan(type?: string, protocol?: string, domain?: string): void;

    /** Stop the current scan */
    stop(): void;

    /** Publish (register) a local service */
    publishService(
      type: string,
      protocol: string,
      domain: string,
      name: string,
      port: number,
      txt?: Record<string, string>,
    ): void;

    /** Unpublish (unregister) a local service by name */
    unpublishService(name: string): void;

    /** Returns the map of currently known resolved services */
    getServices(): Record<string, ZeroconfService>;

    // EventEmitter overloads for known events
    on(event: "resolved", listener: (service: ZeroconfService) => void): this;
    on(event: "remove", listener: (name: string) => void): this;
    on(event: "found", listener: (name: string) => void): this;
    on(event: "update", listener: () => void): this;
    on(event: "start", listener: () => void): this;
    on(event: "stop", listener: () => void): this;
    on(event: "error", listener: (err: Error) => void): this;
    on(event: "published", listener: (service: ZeroconfService) => void): this;
    on(event: "unpublished", listener: (service: ZeroconfService) => void): this;
    on(event: string, listener: (...args: any[]) => void): this;

    removeListener(event: string, listener: (...args: any[]) => void): this;
  }
}
