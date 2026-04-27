import React, { useState } from "react";
import { View, ScrollView, StyleSheet, Pressable, Switch, Platform, Alert, TextInput, Modal } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature, EmergencyContact, TemperatureThresholds } from "@/contexts/TemperatureContext";
import { useAuth } from "@/contexts/AuthContext";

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

function EmergencyContactSection() {
  const { theme } = useTheme();
  const { emergencyContact, setEmergencyContact, alertEmergencyContact } = useTemperature();
  const [showModal, setShowModal] = useState(false);
  const [contactName, setContactName] = useState(emergencyContact?.name || "");
  const [contactPhone, setContactPhone] = useState(emergencyContact?.phone || "");

  const handleSaveContact = () => {
    if (!contactName.trim() || !contactPhone.trim()) {
      Alert.alert("Error", "Please enter both name and phone number");
      return;
    }
    setEmergencyContact({ name: contactName.trim(), phone: contactPhone.trim() });
    setShowModal(false);
  };

  const handleRemoveContact = () => {
    Alert.alert(
      "Remove Contact",
      "Are you sure you want to remove the emergency contact?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Remove", 
          style: "destructive", 
          onPress: () => {
            setEmergencyContact(null);
            setContactName("");
            setContactPhone("");
          }
        },
      ]
    );
  };

  const handleTestAlert = async () => {
    const success = await alertEmergencyContact();
    if (success) {
      Alert.alert("Success", "Emergency alert sent successfully");
    } else {
      Alert.alert("Error", "Failed to send emergency alert");
    }
  };

  return (
    <>
      <Card style={styles.sectionCard}>
        <ThemedText type="headline" style={styles.sectionTitle}>Emergency Contact</ThemedText>
        {emergencyContact ? (
          <>
            <SettingRow
              icon="user"
              title={emergencyContact.name}
              subtitle={emergencyContact.phone}
              onPress={() => {
                setContactName(emergencyContact.name);
                setContactPhone(emergencyContact.phone);
                setShowModal(true);
              }}
              showChevron
            />
            <SettingRow
              icon="phone"
              title="Test Alert"
              subtitle="Send test message to contact"
              onPress={handleTestAlert}
              showChevron
            />
            <SettingRow
              icon="user-minus"
              title="Remove Contact"
              onPress={handleRemoveContact}
              danger
            />
          </>
        ) : (
          <SettingRow
            icon="user-plus"
            title="Add Emergency Contact"
            subtitle="Get notified when temperature is abnormal"
            onPress={() => setShowModal(true)}
            showChevron
          />
        )}
      </Card>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setShowModal(false)}>
              <ThemedText type="body" style={{ color: theme.primary }}>Cancel</ThemedText>
            </Pressable>
            <ThemedText type="headline">Emergency Contact</ThemedText>
            <Pressable onPress={handleSaveContact}>
              <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>Save</ThemedText>
            </Pressable>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Contact Name</ThemedText>
              <TextInput
                style={[styles.textInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundSecondary }]}
                placeholder="Enter name"
                placeholderTextColor={theme.textSecondary}
                value={contactName}
                onChangeText={setContactName}
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Phone Number</ThemedText>
              <TextInput
                style={[styles.textInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundSecondary }]}
                placeholder="Enter phone number"
                placeholderTextColor={theme.textSecondary}
                value={contactPhone}
                onChangeText={setContactPhone}
                keyboardType="phone-pad"
              />
            </View>

            <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              This contact will receive an SMS alert when your temperature goes outside the safe range.
            </ThemedText>
          </View>
        </View>
      </Modal>
    </>
  );
}

function ThresholdsSection() {
  const { theme } = useTheme();
  const { thresholds, setThresholds, useCelsius, getFormattedTemperature } = useTemperature();
  const [showModal, setShowModal] = useState(false);
  const [minTemp, setMinTemp] = useState(thresholds.minSafe.toString());
  const [maxTemp, setMaxTemp] = useState(thresholds.maxSafe.toString());

  const handleSaveThresholds = () => {
    const min = parseFloat(minTemp);
    const max = parseFloat(maxTemp);

    if (isNaN(min) || isNaN(max)) {
      Alert.alert("Error", "Please enter valid numbers");
      return;
    }

    if (min >= max) {
      Alert.alert("Error", "Minimum temperature must be less than maximum");
      return;
    }

    if (min < 30 || max > 45) {
      Alert.alert("Error", "Temperature thresholds must be between 30°C and 45°C");
      return;
    }

    setThresholds({ minSafe: min, maxSafe: max });
    setShowModal(false);
  };

  const handleResetDefaults = () => {
    setMinTemp("35");
    setMaxTemp("38");
    setThresholds({ minSafe: 35, maxSafe: 38 });
    setShowModal(false);
  };

  return (
    <>
      <Card style={styles.sectionCard}>
        <ThemedText type="headline" style={styles.sectionTitle}>Temperature Thresholds</ThemedText>
        <SettingRow
          icon="arrow-down"
          title="Minimum Safe Temperature"
          subtitle={`Below this triggers hypothermia alert`}
          value={<ThemedText type="body" style={{ color: theme.primary }}>{getFormattedTemperature(thresholds.minSafe)}</ThemedText>}
          onPress={() => setShowModal(true)}
        />
        <SettingRow
          icon="arrow-up"
          title="Maximum Safe Temperature"
          subtitle={`Above this triggers hyperthermia alert`}
          value={<ThemedText type="body" style={{ color: theme.primary }}>{getFormattedTemperature(thresholds.maxSafe)}</ThemedText>}
          onPress={() => setShowModal(true)}
        />
      </Card>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.backgroundRoot }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setShowModal(false)}>
              <ThemedText type="body" style={{ color: theme.primary }}>Cancel</ThemedText>
            </Pressable>
            <ThemedText type="headline">Temperature Thresholds</ThemedText>
            <Pressable onPress={handleSaveThresholds}>
              <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>Save</ThemedText>
            </Pressable>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Minimum Safe Temperature (°C)</ThemedText>
              <TextInput
                style={[styles.textInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundSecondary }]}
                placeholder="35"
                placeholderTextColor={theme.textSecondary}
                value={minTemp}
                onChangeText={setMinTemp}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>Maximum Safe Temperature (°C)</ThemedText>
              <TextInput
                style={[styles.textInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.backgroundSecondary }]}
                placeholder="38"
                placeholderTextColor={theme.textSecondary}
                value={maxTemp}
                onChangeText={setMaxTemp}
                keyboardType="decimal-pad"
              />
            </View>

            <Pressable
              onPress={handleResetDefaults}
              style={[styles.resetButton, { borderColor: theme.border }]}
            >
              <Feather name="refresh-cw" size={16} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary }}>Reset to Defaults</ThemedText>
            </Pressable>

            <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              Alerts are triggered when temperature falls below minimum (hypothermia) or rises above maximum (hyperthermia).
            </ThemedText>
          </View>
        </View>
      </Modal>
    </>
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

function AccountSection() {
  const { theme } = useTheme();
  const { user, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: signOut },
      ]
    );
  };

  return (
    <Card style={styles.sectionCard}>
      <ThemedText type="headline" style={styles.sectionTitle}>Account</ThemedText>
      <SettingRow
        icon="mail"
        title="Email"
        value={<ThemedText type="small" style={{ color: theme.textSecondary }}>{user?.email}</ThemedText>}
      />
      <SettingRow
        icon="log-out"
        title="Sign Out"
        onPress={handleSignOut}
        danger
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
  const { user } = useAuth();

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
        <ThemedText type="h3">{user?.name || "TTC User"}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          Stay safe, stay healthy
        </ThemedText>
      </View>

      <SensorSection />
      <EmergencyContactSection />
      <ThresholdsSection />
      <PreferencesSection />
      <AccountSection />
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
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  modalContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  inputGroup: {
    gap: Spacing.xs,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: 16,
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
  },
});
