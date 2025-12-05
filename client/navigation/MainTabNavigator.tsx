import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MonitorStackNavigator from "@/navigation/MonitorStackNavigator";
import HistoryStackNavigator from "@/navigation/HistoryStackNavigator";
import AlertsStackNavigator from "@/navigation/AlertsStackNavigator";
import ProfileStackNavigator from "@/navigation/ProfileStackNavigator";
import { useTheme } from "@/hooks/useTheme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { Spacing } from "@/constants/theme";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";

export type MainTabParamList = {
  MonitorTab: undefined;
  HistoryTab: undefined;
  AlertsTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

function FloatingActionButton() {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <Pressable
      onPress={() => navigation.navigate("SensorPairing")}
      style={({ pressed }) => [
        styles.fab,
        { 
          backgroundColor: theme.primary,
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
      ]}
    >
      <Feather name="bluetooth" size={24} color="#FFFFFF" />
    </Pressable>
  );
}

function TabBarWithFAB({ state, descriptors, navigation }: any) {
  const { theme, isDark } = useTheme();

  return (
    <View style={styles.tabBarContainer}>
      {Platform.OS === "ios" ? (
        <BlurView
          intensity={100}
          tint={isDark ? "dark" : "light"}
          style={[StyleSheet.absoluteFill, styles.blurView]}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.backgroundRoot }]} />
      )}
      <View style={styles.tabBar}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          let iconName: keyof typeof Feather.glyphMap = "home";
          if (route.name === "MonitorTab") iconName = "activity";
          else if (route.name === "HistoryTab") iconName = "bar-chart-2";
          else if (route.name === "AlertsTab") iconName = "bell";
          else if (route.name === "ProfileTab") iconName = "user";

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.tabButton}
            >
              <Feather
                name={iconName}
                size={24}
                color={isFocused ? theme.tabIconSelected : theme.tabIconDefault}
              />
            </Pressable>
          );
        })}
      </View>
      <FloatingActionButton />
    </View>
  );
}

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="MonitorTab"
      tabBar={(props) => <TabBarWithFAB {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="MonitorTab"
        component={MonitorStackNavigator}
        options={{ title: "Monitor" }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={HistoryStackNavigator}
        options={{ title: "History" }}
      />
      <Tab.Screen
        name="AlertsTab"
        component={AlertsStackNavigator}
        options={{ title: "Alerts" }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === "ios" ? 88 : 70,
    paddingBottom: Platform.OS === "ios" ? 34 : 10,
  },
  blurView: {
    borderTopWidth: 0,
  },
  tabBar: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    minWidth: 44,
    minHeight: 44,
  },
  fab: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 50 : 30,
    alignSelf: "center",
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 4,
  },
});
