import React from "react";
import { View, ScrollView, StyleSheet, Pressable, Linking, Platform, Alert as RNAlert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature, Alert } from "@/contexts/TemperatureContext";

function EmergencyGuidanceCard() {
  const { theme } = useTheme();

  const hypothermiaSteps = [
    "Move to a warm, dry location",
    "Remove any wet clothing",
    "Wrap in blankets or warm clothing",
    "Drink warm (not hot) beverages",
    "Seek medical attention if severe",
  ];

  const hyperthermiaSteps = [
    "Move to a cool, shaded area",
    "Remove excess clothing",
    "Apply cool water to skin",
    "Drink cool water frequently",
    "Seek medical attention if symptoms persist",
  ];

  const handleEmergencyCall = () => {
    const phoneNumber = "tel:911";
    if (Platform.OS === "web") {
      RNAlert.alert("Emergency", "Call 911 for emergency assistance");
      return;
    }
    Linking.openURL(phoneNumber).catch(() => {
      RNAlert.alert("Error", "Unable to make emergency call");
    });
  };

  return (
    <Card style={styles.guidanceCard}>
      <View style={styles.guidanceHeader}>
        <Feather name="info" size={20} color={theme.primary} />
        <ThemedText type="headline">Emergency Guidance</ThemedText>
      </View>

      <View style={styles.guidanceSection}>
        <View style={styles.guidanceTitleRow}>
          <View style={[styles.guidanceIcon, { backgroundColor: `${theme.hypothermiaBlue}20` }]}>
            <Feather name="thermometer" size={16} color={theme.hypothermiaBlue} />
          </View>
          <ThemedText type="body" style={{ fontWeight: "600" }}>Hypothermia</ThemedText>
        </View>
        {hypothermiaSteps.map((step, index) => (
          <View key={index} style={styles.guidanceStep}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>{index + 1}.</ThemedText>
            <ThemedText type="small" style={{ flex: 1 }}>{step}</ThemedText>
          </View>
        ))}
      </View>

      <View style={[styles.guidanceDivider, { backgroundColor: theme.border }]} />

      <View style={styles.guidanceSection}>
        <View style={styles.guidanceTitleRow}>
          <View style={[styles.guidanceIcon, { backgroundColor: `${theme.dangerRed}20` }]}>
            <Feather name="thermometer" size={16} color={theme.dangerRed} />
          </View>
          <ThemedText type="body" style={{ fontWeight: "600" }}>Hyperthermia</ThemedText>
        </View>
        {hyperthermiaSteps.map((step, index) => (
          <View key={index} style={styles.guidanceStep}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>{index + 1}.</ThemedText>
            <ThemedText type="small" style={{ flex: 1 }}>{step}</ThemedText>
          </View>
        ))}
      </View>

      <Pressable
        onPress={handleEmergencyCall}
        style={({ pressed }) => [
          styles.emergencyButton,
          { backgroundColor: theme.dangerRed, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Feather name="phone" size={18} color="#FFFFFF" />
        <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "600" }}>
          Call Emergency Services
        </ThemedText>
      </Pressable>
    </Card>
  );
}

function AlertItem({ alert }: { alert: Alert }) {
  const { theme } = useTheme();
  const { getFormattedTemperature, dismissAlert } = useTemperature();

  const isHypothermia = alert.type === "hypothermia";
  const color = isHypothermia ? theme.hypothermiaBlue : theme.dangerRed;
  const date = new Date(alert.timestamp);

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  };

  return (
    <Card style={[styles.alertItem, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      <View style={styles.alertHeader}>
        <View style={styles.alertTitleRow}>
          <View style={[styles.alertIcon, { backgroundColor: `${color}20` }]}>
            <Feather name="alert-octagon" size={18} color={color} />
          </View>
          <ThemedText type="headline" style={{ color }}>
            {isHypothermia ? "Hypothermia" : "Hyperthermia"}
          </ThemedText>
        </View>
        {!alert.dismissed ? (
          <Pressable
            onPress={() => dismissAlert(alert.id)}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Feather name="x" size={20} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.alertDetails}>
        <View style={styles.alertDetailItem}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>Time</ThemedText>
          <ThemedText type="small">
            {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </ThemedText>
        </View>
        <View style={styles.alertDetailItem}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>Duration</ThemedText>
          <ThemedText type="small">{formatDuration(alert.duration)}</ThemedText>
        </View>
        <View style={styles.alertDetailItem}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {isHypothermia ? "Lowest" : "Peak"} Temp
          </ThemedText>
          <ThemedText type="small">{getFormattedTemperature(alert.peakTemperature)}</ThemedText>
        </View>
      </View>
    </Card>
  );
}

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { alerts, clearAlerts } = useTemperature();

  const activeAlerts = alerts.filter(a => !a.dismissed);
  const dismissedAlerts = alerts.filter(a => a.dismissed);

  const handleClearAll = () => {
    RNAlert.alert(
      "Clear All Alerts",
      "Are you sure you want to clear all alert history?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear", style: "destructive", onPress: clearAlerts },
      ]
    );
  };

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
      <EmergencyGuidanceCard />

      <View style={styles.alertsSection}>
        <View style={styles.sectionHeader}>
          <ThemedText type="headline">Alert History</ThemedText>
          {alerts.length > 0 ? (
            <Pressable onPress={handleClearAll} hitSlop={8}>
              <ThemedText type="small" style={{ color: theme.dangerRed }}>Clear All</ThemedText>
            </Pressable>
          ) : null}
        </View>

        {alerts.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.emptyIcon, { backgroundColor: `${theme.safeGreen}20` }]}>
              <Feather name="check-circle" size={32} color={theme.safeGreen} />
            </View>
            <ThemedText type="body" style={{ marginTop: Spacing.md }}>No alerts</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
              Temperature events will appear here when detected
            </ThemedText>
          </View>
        ) : (
          <View style={styles.alertsList}>
            {activeAlerts.map((alert) => (
              <AlertItem key={alert.id} alert={alert} />
            ))}
            {dismissedAlerts.length > 0 && activeAlerts.length > 0 ? (
              <ThemedText type="caption" style={[styles.dismissedLabel, { color: theme.textSecondary }]}>
                Dismissed
              </ThemedText>
            ) : null}
            {dismissedAlerts.map((alert) => (
              <AlertItem key={alert.id} alert={alert} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  guidanceCard: {
    padding: Spacing.lg,
  },
  guidanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  guidanceSection: {
    gap: Spacing.sm,
  },
  guidanceTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  guidanceIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  guidanceStep: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingLeft: Spacing.lg,
  },
  guidanceDivider: {
    height: 1,
    marginVertical: Spacing.lg,
  },
  emergencyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
  },
  alertsSection: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyState: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  alertsList: {
    gap: Spacing.md,
  },
  alertItem: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  alertTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  alertIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  alertDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  alertDetailItem: {
    gap: Spacing.xs,
  },
  dismissedLabel: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
});
