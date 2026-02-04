import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, ActivityIndicator, Linking, ScrollView, StyleSheet as RNStyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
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
import { BLEDevice } from "@/services/BLEService";

function ScanningAnimation() {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.5, { duration: 1500, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 0 })
      ),
      -1
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
        withTiming(0.8, { duration: 0 })
      ),
      -1
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.scanningContainer}>
      <Animated.View
        style={[
          styles.scanningRing,
          { borderColor: theme.primary },
          ringStyle,
        ]}
      />
      <View style={[styles.bluetoothCircle, { backgroundColor: theme.primary }]}>
        <Feather name="bluetooth" size={32} color="#FFFFFF" />
      </View>
    </View>
  );
}

function DeviceItem({
  device,
  onConnect,
  isConnecting,
}: {
  device: BLEDevice;
  onConnect: () => void;
  isConnecting: boolean;
}) {
  const { theme } = useTheme();

  const getSignalStrength = (rssi: number): number => {
    const minRssi = -100;
    const maxRssi = -30;
    const percentage = ((rssi - minRssi) / (maxRssi - minRssi)) * 100;
    return Math.max(0, Math.min(100, percentage));
  };

  const signalStrength = getSignalStrength(device.rssi);
  const isTTC = device.isTTCSensor;

  const cardStyle = isTTC 
    ? { ...styles.deviceCard, borderWidth: 2, borderColor: theme.primary }
    : styles.deviceCard;

  return (
    <Card style={cardStyle}>
      <View style={styles.deviceInfo}>
        <View style={[styles.deviceIcon, { backgroundColor: isTTC ? theme.primary : `${theme.primary}20` }]}>
          <Feather name="thermometer" size={20} color={isTTC ? "#FFFFFF" : theme.primary} />
        </View>
        <View style={styles.deviceDetails}>
          <View style={styles.deviceNameRow}>
            <ThemedText type="headline">{device.name}</ThemedText>
            {isTTC ? (
              <View style={[styles.ttcBadge, { backgroundColor: theme.primary }]}>
                <ThemedText type="small" style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "700" }}>
                  TTC
                </ThemedText>
              </View>
            ) : null}
          </View>
          <View style={styles.signalRow}>
            <Feather name="wifi" size={12} color={theme.textSecondary} />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Signal: {Math.round(signalStrength)}%
            </ThemedText>
          </View>
        </View>
      </View>
      <Pressable
        onPress={onConnect}
        disabled={isConnecting}
        style={({ pressed }) => [
          styles.connectButton,
          {
            backgroundColor: theme.primary,
            opacity: pressed || isConnecting ? 0.7 : 1,
          },
        ]}
      >
        {isConnecting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>
            Connect
          </ThemedText>
        )}
      </Pressable>
    </Card>
  );
}

function NRFConnectHelp() {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <Card style={styles.helpCard}>
      <Pressable 
        onPress={() => setExpanded(!expanded)}
        style={styles.helpHeader}
      >
        <View style={styles.helpHeaderLeft}>
          <Feather name="help-circle" size={18} color={theme.primary} />
          <ThemedText type="body" style={{ fontWeight: "600" }}>
            Using nRF Connect
          </ThemedText>
        </View>
        <Feather 
          name={expanded ? "chevron-up" : "chevron-down"} 
          size={20} 
          color={theme.textSecondary} 
        />
      </Pressable>
      
      {expanded ? (
        <View style={styles.helpContent}>
          <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
            To set up "TTC sensor" with nRF Connect:
          </ThemedText>
          
          <View style={styles.helpStep}>
            <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>1</ThemedText>
            </View>
            <ThemedText type="small" style={{ flex: 1 }}>
              Open nRF Connect on another device
            </ThemedText>
          </View>
          
          <View style={styles.helpStep}>
            <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>2</ThemedText>
            </View>
            <ThemedText type="small" style={{ flex: 1 }}>
              Go to "Advertiser" tab and create new advertiser
            </ThemedText>
          </View>
          
          <View style={styles.helpStep}>
            <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>3</ThemedText>
            </View>
            <ThemedText type="small" style={{ flex: 1 }}>
              Set the device name to "TTC sensor"
            </ThemedText>
          </View>
          
          <View style={styles.helpStep}>
            <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>4</ThemedText>
            </View>
            <ThemedText type="small" style={{ flex: 1 }}>
              Add "Health Thermometer" service (UUID: 0x1809)
            </ThemedText>
          </View>
          
          <View style={styles.helpStep}>
            <View style={[styles.stepNumber, { backgroundColor: theme.primary }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>5</ThemedText>
            </View>
            <ThemedText type="small" style={{ flex: 1 }}>
              Start advertising, then connect from this app
            </ThemedText>
          </View>

          <View style={[styles.helpNote, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name="check-circle" size={14} color={theme.primary} />
            <ThemedText type="caption" style={{ flex: 1, color: theme.textSecondary }}>
              Devices named "TTC sensor" will be highlighted and shown at the top of the list
            </ThemedText>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

export default function SensorPairingScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { 
    connectSensor, 
    isConnected, 
    isScanning, 
    discoveredDevices, 
    startScanning, 
    stopScanning,
    bluetoothEnabled,
  } = useTemperature();

  const [connectingId, setConnectingId] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) {
      navigation.goBack();
    }
  }, [isConnected, navigation]);

  useEffect(() => {
    if (Platform.OS !== "web" && bluetoothEnabled) {
      startScanning();
    }
    
    return () => {
      stopScanning();
    };
  }, [bluetoothEnabled]);

  const handleConnect = async (deviceId: string) => {
    setConnectingId(deviceId);
    const success = await connectSensor(deviceId);
    if (success) {
      navigation.goBack();
    }
    setConnectingId(null);
  };

  const handleScanAgain = () => {
    startScanning();
  };

  const handleOpenBluetoothSettings = async () => {
    if (Platform.OS === "ios") {
      try {
        await Linking.openURL("App-Prefs:Bluetooth");
      } catch {
        try {
          await Linking.openSettings();
        } catch {}
      }
    } else if (Platform.OS === "android") {
      try {
        await Linking.sendIntent("android.settings.BLUETOOTH_SETTINGS");
      } catch {
        try {
          await Linking.openSettings();
        } catch {}
      }
    }
  };

  if (Platform.OS === "web") {
    return (
      <ThemedView style={styles.container}>
        <ScrollView 
          style={{ flex: 1 }}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
        >
          <View style={styles.noDevicesContainer}>
            <View style={[styles.noDevicesIcon, { backgroundColor: `${theme.textSecondary}20` }]}>
              <Feather name="bluetooth" size={32} color={theme.textSecondary} />
            </View>
            <ThemedText type="h3" style={{ textAlign: "center" }}>
              Bluetooth Not Available
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
              Bluetooth sensor pairing requires a native iOS or Android app. Build and install this app on your device to use real Bluetooth sensors.
            </ThemedText>
          </View>
          <NRFConnectHelp />
        </ScrollView>
      </ThemedView>
    );
  }

  if (!bluetoothEnabled) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
          <View style={styles.noDevicesContainer}>
            <View style={[styles.noDevicesIcon, { backgroundColor: `${theme.dangerRed}20` }]}>
              <Feather name="bluetooth" size={32} color={theme.dangerRed} />
            </View>
            <ThemedText type="h3" style={{ textAlign: "center" }}>
              Bluetooth is Off
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
              Please enable Bluetooth to scan for temperature sensors
            </ThemedText>
            <Pressable
              onPress={handleOpenBluetoothSettings}
              style={({ pressed }) => [
                styles.settingsButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="settings" size={18} color="#FFFFFF" />
              <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "600" }}>
                Open Bluetooth Settings
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        {isScanning ? (
          <View style={styles.scanningSection}>
            <ScanningAnimation />
            <ThemedText type="h3" style={styles.scanningTitle}>
              Searching for sensors...
            </ThemedText>
            <ThemedText type="body" style={[styles.scanningSubtitle, { color: theme.textSecondary }]}>
              Looking for nRF Connect or BLE temperature sensors
            </ThemedText>
          </View>
        ) : null}

        {discoveredDevices.length > 0 ? (
          <View style={styles.devicesSection}>
            <ThemedText type="headline" style={styles.devicesTitle}>
              {isScanning ? "Found Devices" : "Available Sensors"}
            </ThemedText>
            <View style={styles.devicesList}>
              {[...discoveredDevices]
                .sort((a, b) => (b.isTTCSensor ? 1 : 0) - (a.isTTCSensor ? 1 : 0))
                .map((device) => (
                  <DeviceItem
                    key={device.id}
                    device={device}
                    onConnect={() => handleConnect(device.id)}
                    isConnecting={connectingId === device.id}
                  />
                ))}
            </View>
          </View>
        ) : !isScanning ? (
          <View style={styles.noDevicesContainer}>
            <View style={[styles.noDevicesIcon, { backgroundColor: `${theme.textSecondary}20` }]}>
              <Feather name="bluetooth" size={32} color={theme.textSecondary} />
            </View>
            <ThemedText type="body" style={{ textAlign: "center" }}>
              No sensors found
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
              Make sure nRF Connect is advertising or your sensor is powered on
            </ThemedText>
          </View>
        ) : null}

        <NRFConnectHelp />

        {!isScanning ? (
          <View style={styles.bottomButtons}>
            <Pressable
              onPress={handleScanAgain}
              style={({ pressed }) => [
                styles.scanAgainButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="refresh-cw" size={18} color="#FFFFFF" />
              <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "600" }}>
                Scan Again
              </ThemedText>
            </Pressable>
            
            <Pressable
              onPress={handleOpenBluetoothSettings}
              style={({ pressed }) => [
                styles.settingsLinkButton,
                {
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="settings" size={16} color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.primary, fontWeight: "500" }}>
                Open Bluetooth Settings
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  scanningSection: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    gap: Spacing.lg,
  },
  scanningContainer: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  scanningRing: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
  },
  bluetoothCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
  },
  scanningTitle: {
    textAlign: "center",
  },
  scanningSubtitle: {
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
  devicesSection: {
    gap: Spacing.md,
  },
  devicesTitle: {
    marginBottom: Spacing.xs,
  },
  devicesList: {
    gap: Spacing.md,
  },
  deviceCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  deviceInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  deviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  deviceDetails: {
    flex: 1,
    gap: 2,
  },
  deviceNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  signalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  ttcBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  connectButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    minWidth: 80,
    alignItems: "center",
  },
  noDevicesContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  noDevicesIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  bottomButtons: {
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  scanAgainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  settingsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
  },
  settingsLinkButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  helpCard: {
    overflow: "hidden",
  },
  helpHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  helpHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  helpContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  helpStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  helpNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
  },
});
