import "react-native-get-random-values";
import "react-native-reanimated";
import "./src/i18n";
import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import type { NavigationContainerRef } from "@react-navigation/native";
import { useMutation } from "convex/react";
import { useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { ConvexProvider } from "./src/providers/ConvexProvider";
import { VoiceProvider } from "./src/voice/VoiceProvider";
import { AdapterManager } from "./src/providers/AdapterManager";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { registerForPushNotifications } from "./src/notifications/setup";
import { setupNotificationListeners } from "./src/notifications/handlers";
import type { RootStackParamList } from "./src/navigation/types";

// When convex generate runs, replace with: import { api } from "../convex/_generated/api"
// and use api.pushNotifications.savePushToken
const savePushTokenRef = makeFunctionReference<"mutation", { token: string }, null>(
  "pushNotifications:savePushToken"
);

/** Inner component — must live inside ConvexProvider to access auth + mutations. */
function PushTokenRegistrar() {
  const { isAuthenticated } = useConvexAuth();
  const savePushToken = useMutation(savePushTokenRef);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function register() {
      const token = await registerForPushNotifications();
      if (token) {
        await savePushToken({ token });
      }
    }

    register();

    // Re-register token when the app comes back to the foreground
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === "active") {
        register();
      }
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => subscription.remove();
  }, [isAuthenticated, savePushToken]);

  return null;
}

export default function App() {
  const navigationRef =
    useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    // Set up notification response listener for tapped notifications
    if (navigationRef.current) {
      return setupNotificationListeners(navigationRef.current);
    }
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexProvider>
        <PushTokenRegistrar />
        <VoiceProvider>
          <AdapterManager>
            <StatusBar style="light" />
            <RootNavigator navigationRef={navigationRef} />
          </AdapterManager>
        </VoiceProvider>
      </ConvexProvider>
    </GestureHandlerRootView>
  );
}
