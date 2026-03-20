import "react-native-get-random-values";
import "react-native-reanimated";
import "./src/i18n";
import { useEffect, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import type { NavigationContainerRef } from "@react-navigation/native";
import { ConvexProvider } from "./src/providers/ConvexProvider";
import { VoiceProvider } from "./src/voice/VoiceProvider";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { registerForPushNotifications } from "./src/notifications/setup";
import { setupNotificationListeners } from "./src/notifications/handlers";
import type { RootStackParamList } from "./src/navigation/types";

export default function App() {
  const navigationRef =
    useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    // Register for push notifications and log the token (save it via Convex once auth is ready)
    registerForPushNotifications().then((token) => {
      if (token) {
        console.log("Push token:", token);
      }
    });

    // Set up notification response listener for tapped notifications
    if (navigationRef.current) {
      return setupNotificationListeners(navigationRef.current);
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexProvider>
        <VoiceProvider>
          <StatusBar style="light" />
          <RootNavigator navigationRef={navigationRef} />
        </VoiceProvider>
      </ConvexProvider>
    </GestureHandlerRootView>
  );
}
