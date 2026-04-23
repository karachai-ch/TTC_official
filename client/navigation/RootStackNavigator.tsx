import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import SensorPairingScreen from "@/screens/SensorPairingScreen";
import AlertOverlayScreen from "@/screens/AlertOverlayScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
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

  return (
    <Stack.Navigator screenOptions={screenOptions}>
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
    </Stack.Navigator>
  );
}
