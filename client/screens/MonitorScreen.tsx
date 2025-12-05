import React, { useEffect, useRef } from "react";
import { View, ScrollView, StyleSheet, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature } from "@/contexts/TemperatureContext";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

const GAUGE_SIZE = 220;
const GAUGE_STROKE = 12;

function TemperatureGauge() {
  const { theme } = useTheme();
  const { currentTemperature, temperatureStatus, getFormattedTemperature, isConnected } = useTemperature();
  
  const pulseScale = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (temperatureStatus === "danger") {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 500, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    } else {
      pulseScale.value = withSpring(1);
    }
  }, [temperatureStatus]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const getStatusColor = () => {
    switch (temperatureStatus) {
      case "danger":
        return currentTemperature && currentTemperature < 35 ? theme.hypothermiaBlue : theme.dangerRed;
      case "warning":
        return theme.warningYellow;
      default:
        return theme.safeGreen;
    }
  };

  const getRingProgress = () => {
    if (!currentTemperature) return 0;
    const min = 33;
    const max = 40;
    const progress = (currentTemperature - min) / (max - min);
    return Math.max(0, Math.min(1, progress));
  };

  const statusColor = getStatusColor();
  const progress = getRingProgress();
  const circumference = 2 * Math.PI * ((GAUGE_SIZE - GAUGE_STROKE) / 2);
  const strokeDashoffset = circumference * (1 - progress * 0.75);

  if (!isConnected) {
    return (
      <View style={[styles.gaugeContainer, { borderColor: theme.border }]}>
        <View style={styles.gaugeContent}>
          <Feather name="bluetooth" size={48} color={theme.textSecondary} />
          <ThemedText type="body" style={[styles.noConnectionText, { color: theme.textSecondary }]}>
            No sensor connected
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.gaugeContainer, pulseStyle]}>
      <View style={styles.svgContainer}>
        <View
          style={[
            styles.gaugeRingBackground,
            {
              borderColor: theme.backgroundSecondary,
              width: GAUGE_SIZE,
              height: GAUGE_SIZE,
              borderRadius: GAUGE_SIZE / 2,
              borderWidth: GAUGE_STROKE,
            },
          ]}
        />
        <View
          style={[
            styles.gaugeRingProgress,
            {
              borderColor: statusColor,
              borderRightColor: "transparent",
              borderBottomColor: progress > 0.5 ? statusColor : "transparent",
              width: GAUGE_SIZE,
              height: GAUGE_SIZE,
              borderRadius: GAUGE_SIZE / 2,
              borderWidth: GAUGE_STROKE,
              transform: [{ rotate: `-135deg` }],
            },
          ]}
        />
      </View>
      <View style={styles.gaugeContent}>
        <ThemedText type="largeTitle" style={[styles.temperatureText, { color: statusColor }]}>
          {currentTemperature ? getFormattedTemperature(currentTemperature) : "--"}
        </ThemedText>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          Current Temperature
        </ThemedText>
      </View>
    </Animated.View>
  );
}

function StatusCard() {
  const { theme } = useTheme();
  const { temperatureStatus, currentTemperature, isConnected } = useTemperature();

  if (!isConnected) return null;

  const getStatusInfo = () => {
    if (!currentTemperature) return { icon: "help-circle" as const, text: "Loading...", color: theme.textSecondary };
    
    switch (temperatureStatus) {
      case "danger":
        if (currentTemperature < 35) {
          return { icon: "alert-octagon" as const, text: "Danger: Hypothermia Detected", color: theme.hypothermiaBlue };
        }
        return { icon: "alert-octagon" as const, text: "Danger: Hyperthermia Detected", color: theme.dangerRed };
      case "warning":
        if (currentTemperature < 35) {
          return { icon: "alert-triangle" as const, text: "Warning: Hypothermia Risk", color: theme.warningYellow };
        }
        return { icon: "alert-triangle" as const, text: "Warning: Hyperthermia Risk", color: theme.warningYellow };
      default:
        return { icon: "check-circle" as const, text: "Safe", color: theme.safeGreen };
    }
  };

  const status = getStatusInfo();

  return (
    <Card style={styles.statusCard}>
      <View style={styles.statusContent}>
        <View style={[styles.statusIconContainer, { backgroundColor: `${status.color}20` }]}>
          <Feather name={status.icon} size={24} color={status.color} />
        </View>
        <ThemedText type="headline" style={[styles.statusText, { color: status.color }]}>
          {status.text}
        </ThemedText>
      </View>
    </Card>
  );
}

function CooldownCard() {
  const { theme } = useTheme();
  const { alertType, cooldownSeconds, isConnected } = useTemperature();

  if (!isConnected || !alertType) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <Card style={[styles.cooldownCard, { borderColor: alertType === "hypothermia" ? theme.hypothermiaBlue : theme.dangerRed }]}>
      <View style={styles.cooldownContent}>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          Time in Alert Zone
        </ThemedText>
        <ThemedText type="h1" style={styles.cooldownTime}>
          {formatTime(cooldownSeconds)}
        </ThemedText>
        <View style={styles.cooldownProgress}>
          <View
            style={[
              styles.cooldownProgressBar,
              {
                backgroundColor: alertType === "hypothermia" ? theme.hypothermiaBlue : theme.dangerRed,
                width: `${Math.min(100, (cooldownSeconds / 300) * 100)}%`,
              },
            ]}
          />
        </View>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {alertType === "hypothermia" ? "Warm up to return to safety" : "Cool down to return to safety"}
        </ThemedText>
      </View>
    </Card>
  );
}

function QuickStats() {
  const { theme } = useTheme();
  const { readings, isConnected } = useTemperature();

  if (!isConnected || readings.length === 0) return null;

  const lastReading = readings[readings.length - 1];
  const timeAtCurrent = readings.filter(r => r.status === lastReading.status).length * 2;

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  return (
    <View style={styles.quickStatsRow}>
      <View style={[styles.quickStatItem, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          Time at Status
        </ThemedText>
        <ThemedText type="headline">{formatDuration(timeAtCurrent)}</ThemedText>
      </View>
      <View style={[styles.quickStatItem, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          Last Reading
        </ThemedText>
        <ThemedText type="headline">
          {new Date(lastReading.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </ThemedText>
      </View>
    </View>
  );
}

export default function MonitorScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { alertType, currentTemperature } = useTemperature();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const hasShownAlert = useRef(false);

  useEffect(() => {
    if (alertType && !hasShownAlert.current && currentTemperature) {
      hasShownAlert.current = true;
      navigation.navigate("AlertOverlay", { type: alertType, temperature: currentTemperature });
    } else if (!alertType) {
      hasShownAlert.current = false;
    }
  }, [alertType, currentTemperature, navigation]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
        gap: Spacing.xl,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.gaugeSection}>
        <TemperatureGauge />
      </View>
      <StatusCard />
      <CooldownCard />
      <QuickStats />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gaugeSection: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  gaugeContainer: {
    width: GAUGE_SIZE,
    height: GAUGE_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: GAUGE_SIZE / 2,
  },
  svgContainer: {
    position: "absolute",
    width: GAUGE_SIZE,
    height: GAUGE_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeRingBackground: {
    position: "absolute",
  },
  gaugeRingProgress: {
    position: "absolute",
  },
  gaugeContent: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  temperatureText: {
    fontSize: 42,
  },
  noConnectionText: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  statusCard: {
    padding: Spacing.lg,
  },
  statusContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  statusIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    flex: 1,
  },
  cooldownCard: {
    padding: Spacing.xl,
    borderWidth: 2,
    borderRadius: BorderRadius["2xl"],
  },
  cooldownContent: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  cooldownTime: {
    fontSize: 48,
    fontWeight: "700",
  },
  cooldownProgress: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(128,128,128,0.2)",
    borderRadius: 3,
    overflow: "hidden",
    marginVertical: Spacing.sm,
  },
  cooldownProgressBar: {
    height: "100%",
    borderRadius: 3,
  },
  quickStatsRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  quickStatItem: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    gap: Spacing.xs,
  },
});
