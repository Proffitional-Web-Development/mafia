export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Home: undefined;
  RoomLobby: { roomId: string; mode: "online" | "lan" | "local" };
  Game: { gameId: string; mode: "online" | "lan" | "local" };
  Settings: undefined;
  LocalSetup: undefined;
  LanBrowser: undefined;
};
