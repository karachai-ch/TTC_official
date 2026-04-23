import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, ActivityIndicator } from "react-native";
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

interface SimulatedDevice {
  id: string;
  name: string;
  signalStrength: number;
}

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
  device: SimulatedDevice;
  onConnect: () => void;
  isConnecting: boolean;
}) {
  const { theme } = useTheme();

  const getSignalIcon = (): keyof typeof Feather.glyphMap => {
    if (device.signalStrength > 75) return "wifi";
    if (device.signalStrength > 50) return "wifi";
    return "wifi";
  };

  return (
    <Card style={styles.deviceCard}>
      <View style={styles.deviceInfo}>
        <View style={[styles.deviceIcon, { backgroundColor: `${theme.primary}20` }]}>
          <Feather name="thermometer" size={20} color={theme.primary} />
        </View>
        <View style={styles.deviceDetails}>
          <ThemedText type="headline">{device.name}</ThemedText>
          <View style={styles.signalRow}>
            <Feather name={getSignalIcon()} size={12} color={theme.textSecondary} />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Signal: {device.signalStrength}%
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
  const { connectSensor, isConnected } = useTemperature();

  const [isScanning, setIsScanning] = useState(true);
  const [devices, setDevices] = useState<SimulatedDevice[]>([]);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) {
      navigation.goBack();
    }
  }, [isConnected, navigation]);

  useEffect(() => {
    if (isScanning) {
      const timer = setTimeout(() => {
        setDevices([
          { id: "1", name: "ThermoSense Pro", signalStrength: 92 },
          { id: "2", name: "SkinTemp Monitor", signalStrength: 78 },
          { id: "3", name: "BioTherm Sensor", signalStrength: 65 },
        ]);
        setIsScanning(false);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isScanning]);

  const handleConnect = async (deviceId: string) => {
    setConnectingId(deviceId);
    const success = await connectSensor();
    if (success) {
      navigation.goBack();
    }
    setConnectingId(null);
  };

  const handleScanAgain = () => {
    setDevices([]);
    setIsScanning(true);
  };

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
          </View>
        ) : (
          <View style={styles.devicesSection}>
            {devices.length === 0 ? (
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
                  {devices.map((device) => (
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
        ) : null}

        {Platform.OS === "web" ? (
          <View style={[styles.webNote, { backgroundColor: `${theme.warningYellow}20` }]}>
            <Feather name="info" size={16} color={theme.warningYellow} />
            <ThemedText type="small" style={{ flex: 1, color: theme.text }}>
              For full Bluetooth functionality, run this app in Expo Go on your mobile device.
            </ThemedText>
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
    justifyContent: "center",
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
  scanAgainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: "auto",
  },
  webNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
  },
});
