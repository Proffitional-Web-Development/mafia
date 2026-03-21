// Mock for react-native-tcp-socket — allows LanHost tests to run in Vitest/Node
import { EventEmitter } from "events";

class MockSocket extends EventEmitter {
  destroyed = false;
  write(data: string) { /* no-op */ }
  destroy() { this.destroyed = true; this.emit("close"); }
}

const TcpSocket = {
  createServer(connectionHandler: (socket: MockSocket) => void) {
    const server = new EventEmitter() as EventEmitter & {
      listen: (opts: any, cb?: () => void) => void;
      close: () => void;
    };
    server.listen = (_opts: any, cb?: () => void) => {
      if (cb) setTimeout(cb, 0);
    };
    server.close = () => {};
    return server;
  },
  createConnection(opts: any, onConnect?: () => void) {
    const socket = new MockSocket();
    if (onConnect) setTimeout(onConnect, 0);
    return socket;
  },
};

export default TcpSocket;
