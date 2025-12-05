import React from "react";
import { View, ScrollView, StyleSheet, Pressable, Switch, Platform, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature } from "@/contexts/TemperatureContext";

interface SettingRowProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  value?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  danger?: boolean;
}

function SettingRow({ icon, title, subtitle, value, onPress, showChevron = false, danger = false }: SettingRowProps) {
  const { theme } = useTheme();
  const iconColor = danger ? theme.dangerRed : theme.primary;

  const content = (
    <View style={[styles.settingRow, { borderBottomColor: theme.border }]}>
      <View style={[styles.settingIcon, { backgroundColor: `${iconColor}20` }]}>
        <Feather name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <ThemedText type="body" style={danger ? { color: theme.dangerRed } : undefined}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {value}
      {showChevron ? <Feather name="chevron-right" size={20} color={theme.textSecondary} /> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
        {content}
      </Pressable>
    );
  }

  return content;
}

function SensorSection() {
  const { theme } = useTheme();
  const { isConnected, disconnectSensor } = useTemperature();

  const handleDisconnect = () => {
    Alert.alert(
      "Disconnect Sensor",
      "Are you sure you want to disconnect from the current sensor?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Disconnect", style: "destructive", onPress: disconnectSensor },
      ]
    );
  };

  return (
    <Card style={styles.sectionCard}>
      <ThemedText type="headline" style={styles.sectionTitle}>Sensor</ThemedText>
      <SettingRow
        icon="bluetooth"
        title="Connection Status"
        value={
          <View style={[styles.statusBadge, { backgroundColor: isConnected ? `${theme.safeGreen}20` : `${theme.textSecondary}20` }]}>
            <View style={[styles.statusDot, { backgroundColor: isConnected ? theme.safeGreen : theme.textSecondary }]} />
            <ThemedText type="small" style={{ color: isConnected ? theme.safeGreen : theme.textSecondary }}>
              {isConnected ? "Connected" : "Disconnected"}
            </ThemedText>
          </View>
        }
      />
      {isConnected ? (
        <SettingRow
          icon="x-circle"
          title="Disconnect Sensor"
          onPress={handleDisconnect}
          danger
        />
      ) : null}
    </Card>
  );
}

function PreferencesSection() {
  const { theme } = useTheme();
  const { useCelsius, setUseCelsius } = useTemperature();

  return (
    <Card style={styles.sectionCard}>
      <ThemedText type="headline" style={styles.sectionTitle}>Preferences</ThemedText>
      <SettingRow
        icon="thermometer"
        title="Temperature Unit"
        subtitle={useCelsius ? "Celsius (°C)" : "Fahrenheit (°F)"}
        value={
          <Switch
            value={useCelsius}
            onValueChange={setUseCelsius}
            trackColor={{ false: theme.backgroundSecondary, true: theme.primary }}
            thumbColor={Platform.OS === "android" ? "#FFFFFF" : undefined}
          />
        }
      />
    </Card>
  );
}

function AboutSection() {
  const { theme } = useTheme();

  return (
    <Card style={styles.sectionCard}>
      <ThemedText type="headline" style={styles.sectionTitle}>About</ThemedText>
      <SettingRow
        icon="info"
        title="App Version"
        value={<ThemedText type="small" style={{ color: theme.textSecondary }}>1.0.0</ThemedText>}
      />
      <SettingRow
        icon="shield"
        title="Privacy Policy"
        onPress={() => {}}
        showChevron
      />
      <SettingRow
        icon="file-text"
        title="Terms of Service"
        onPress={() => {}}
        showChevron
      />
    </Card>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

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
      <View style={styles.profileHeader}>
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <Feather name="user" size={32} color="#FFFFFF" />
        </View>
        <ThemedText type="h3">ThermoGuard User</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          Stay safe, stay healthy
        </ThemedText>
      </View>

      <SensorSection />
      <PreferencesSection />
      <AboutSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profileHeader: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  sectionCard: {
    padding: 0,
    overflow: "hidden",
  },
  sectionTitle: {
    padding: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    borderBottomWidth: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
