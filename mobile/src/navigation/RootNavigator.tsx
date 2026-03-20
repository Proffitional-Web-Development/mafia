import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NavigationContainerRef } from "@react-navigation/native";
import type { RootStackParamList } from "./types";
import { linking } from "../linking/config";
import { SplashScreen } from "../screens/SplashScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { AuthScreen } from "../screens/AuthScreen";
import { JoinRoomScreen } from "../screens/JoinRoomScreen";
import { RoomLobbyScreen } from "../screens/RoomLobbyScreen";
import { GameScreen } from "../screens/GameScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { LocalSetupScreen } from "../screens/LocalSetupScreen";
import { LanBrowserScreen } from "../screens/LanBrowserScreen";
import { colors } from "../theme";
import type { RefObject } from "react";

const Stack = createNativeStackNavigator<RootStackParamList>();

interface Props {
  navigationRef?: RefObject<NavigationContainerRef<RootStackParamList> | null>;
}

export function RootNavigator({ navigationRef }: Props) {
  return (
    <NavigationContainer linking={linking} ref={navigationRef}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "slide_from_right",
        }}
      >
        {/* Splash checks auth state and routes to Auth or Home */}
        <Stack.Screen name="Splash" component={SplashScreen} />

        {/* Unauthenticated */}
        <Stack.Screen
          name="Auth"
          component={AuthScreen}
          options={{ animation: "fade" }}
        />

        {/* Authenticated — main flow */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
        <Stack.Screen name="RoomLobby" component={RoomLobbyScreen} />
        <Stack.Screen name="Game" component={GameScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="LocalSetup" component={LocalSetupScreen} />
        <Stack.Screen name="LanBrowser" component={LanBrowserScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
