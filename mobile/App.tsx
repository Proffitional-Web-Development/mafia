import "react-native-get-random-values";
import "react-native-reanimated";
import "./src/i18n";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ConvexProvider } from "./src/providers/ConvexProvider";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </ConvexProvider>
    </GestureHandlerRootView>
  );
}
