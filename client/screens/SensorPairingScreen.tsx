import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, ActivityIndicator, Linking } from "react-native";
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

  return (
    <Card style={styles.deviceCard}>
      <View style={styles.deviceInfo}>
        <View style={[styles.deviceIcon, { backgroundColor: `${theme.primary}20` }]}>
          <Feather name="thermometer" size={20} color={theme.primary} />
        </View>
        <View style={styles.deviceDetails}>
          <ThemedText type="headline">{device.name}</ThemedText>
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
    openBluetoothSettings 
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
        <View style={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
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
        </View>
      </ThemedView>
    );
  }

  if (!bluetoothEnabled) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
          <View style={styles.noDevicesContainer}>
            <View style={[styles.noDevicesIcon, { backgroundColor: `${theme.dangerRed}20` }]}>
              <Feather name="bluetooth-off" size={32} color={theme.dangerRed} />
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
      <View style={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}>
        {isScanning ? (
          <View style={styles.scanningSection}>
            <ScanningAnimation />
            <ThemedText type="h3" style={styles.scanningTitle}>
              Searching for sensors...
            </ThemedText>
            <ThemedText type="body" style={[styles.scanningSubtitle, { color: theme.textSecondary }]}>
              Make sure your Bluetooth sensor is turned on and nearby
            </ThemedText>
            {discoveredDevices.length > 0 ? (
              <View style={styles.liveDevicesSection}>
                <ThemedText type="headline" style={styles.devicesTitle}>
                  Found Devices
                </ThemedText>
                <View style={styles.devicesList}>
                  {discoveredDevices.map((device) => (
                    <DeviceItem
                      key={device.id}
                      device={device}
                      onConnect={() => handleConnect(device.id)}
                      isConnecting={connectingId === device.id}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.devicesSection}>
            {discoveredDevices.length === 0 ? (
              <View style={styles.noDevicesContainer}>
                <View style={[styles.noDevicesIcon, { backgroundColor: `${theme.textSecondary}20` }]}>
                  <Feather name="bluetooth" size={32} color={theme.textSecondary} />
                </View>
                <ThemedText type="body" style={{ textAlign: "center" }}>
                  No sensors found
                </ThemedText>
                <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: "center" }}>
                  Make sure your sensor is powered on and in pairing mode
                </ThemedText>
              </View>
            ) : (
              <>
                <ThemedText type="headline" style={styles.devicesTitle}>
                  Available Sensors
                </ThemedText>
                <View style={styles.devicesList}>
                  {discoveredDevices.map((device) => (
                    <DeviceItem
                      key={device.id}
                      device={device}
                      onConnect={() => handleConnect(device.id)}
                      isConnecting={connectingId === device.id}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        )}

        {!isScanning ? (
          <View style={styles.bottomButtons}>
            <Pressable
              onPress={handleScanAgain}
              style={({ pressed }) => [
                styles.scanAgainButton,
                {
                  backgroundColor: theme.backgroundDefault,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Feather name="refresh-cw" size={18} color={theme.text} />
              <ThemedText type="body" style={{ fontWeight: "500" }}>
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
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  scanningSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: Spacing.xl * 2,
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
  liveDevicesSection: {
    width: "100%",
    marginTop: Spacing.xl,
  },
  devicesSection: {
    flex: 1,
    gap: Spacing.lg,
  },
  devicesTitle: {
    marginBottom: Spacing.sm,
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
  signalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  connectButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    minWidth: 80,
    alignItems: "center",
  },
  noDevicesContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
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
    marginTop: "auto",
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
});
