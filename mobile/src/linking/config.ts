import type { LinkingOptions } from "@react-navigation/native";
import type { RootStackParamList } from "../navigation/types";
import * as Linking from "expo-linking";

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL("/"), "https://yourdomain.com"],
  config: {
    screens: {
      RoomLobby: {
        path: "join/:roomId",
        parse: { roomId: String },
      },
      LanBrowser: "lan",
    },
  },
};
