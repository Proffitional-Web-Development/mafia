import { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import { colors, fontSize } from "../theme";
import { useAuth } from "../hooks/useAuth";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export function SplashScreen({ navigation }: Props) {
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    // Wait for Convex auth to resolve before routing
    if (isLoading) return;

    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigation.replace("Home");
      } else {
        navigation.replace("Auth");
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isLoading, isAuthenticated, navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MAFIA</Text>
      {isLoading && (
        <ActivityIndicator
          style={styles.spinner}
          color={colors.primary}
          size="small"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: colors.textPrimary,
    fontSize: fontSize.xxl,
    fontWeight: "bold",
    letterSpacing: 4,
  },
  spinner: {
    marginTop: 16,
  },
});
