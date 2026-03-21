export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Home: undefined;
  JoinRoom: { mode: "online" | "lan" | "local" };
  RoomLobby: { roomId: string; mode: "online" | "lan" | "local" };
  Game: { gameId: string; mode: "online" | "lan" | "local" };
  Settings: undefined;
  LocalSetup: undefined;
  LanBrowser: undefined;
};
