import React from "react";
import { ActivityIndicator, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import SensorPairingScreen from "@/screens/SensorPairingScreen";
import AlertOverlayScreen from "@/screens/AlertOverlayScreen";
import SignInScreen from "@/screens/SignInScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/hooks/useTheme";

export type RootStackParamList = {
  SignIn: undefined;
  Main: undefined;
  SensorPairing: undefined;
  AlertOverlay: {
    type: "hypothermia" | "hyperthermia";
    temperature: number;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isAuthenticated, isLoading } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.backgroundRoot }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {!isAuthenticated ? (
        <Stack.Screen
          name="SignIn"
          component={SignInScreen}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="SensorPairing"
            component={SensorPairingScreen}
            options={{
              presentation: "modal",
              headerTitle: "Connect Sensor",
            }}
          />
          <Stack.Screen
            name="AlertOverlay"
            component={AlertOverlayScreen}
            options={{
              presentation: "fullScreenModal",
              headerShown: false,
              gestureEnabled: false,
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
