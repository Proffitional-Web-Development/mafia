import * as Notifications from "expo-notifications";
import type { NavigationContainerRef } from "@react-navigation/native";
import type { RootStackParamList } from "../navigation/types";

export function setupNotificationListeners(
  navigation: NavigationContainerRef<RootStackParamList>,
): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data as Record<
        string,
        string
      >;

      if (data.type === "game_starting" && data.roomId) {
        navigation.navigate("RoomLobby", {
          roomId: data.roomId,
          mode: "online",
        });
      }

      if (data.type === "phase_change" && data.gameId) {
        navigation.navigate("Game", { gameId: data.gameId, mode: "online" });
      }

      if (data.type === "game_ended" && data.gameId) {
        navigation.navigate("Game", { gameId: data.gameId, mode: "online" });
      }
    },
  );

  return () => subscription.remove();
}
