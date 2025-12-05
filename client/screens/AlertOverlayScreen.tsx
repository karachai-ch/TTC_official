import React, { useEffect } from "react";
import { View, StyleSheet, Pressable, Platform, Linking, Alert as RNAlert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature } from "@/contexts/TemperatureContext";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type AlertOverlayRouteProp = RouteProp<RootStackParamList, "AlertOverlay">;

export default function AlertOverlayScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute<AlertOverlayRouteProp>();
  const { type, temperature } = route.params;
  const { getFormattedTemperature } = useTemperature();

  const isHypothermia = type === "hypothermia";
  const primaryColor = isHypothermia ? "#007AFF" : "#FF3B30";
  const backgroundColor = isHypothermia ? "#001F3F" : "#3D0000";

  const pulseScale = useSharedValue(1);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );

    if (Platform.OS !== "web") {
      const interval = setInterval(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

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

  const emergencySteps = isHypothermia
    ? [
        "Move to a warm, dry location immediately",
        "Remove any wet clothing",
        "Wrap yourself in blankets or warm clothing",
        "Drink warm (not hot) beverages if conscious",
        "Seek medical attention if symptoms persist",
      ]
    : [
        "Move to a cool, shaded area immediately",
        "Remove excess clothing",
        "Apply cool water to skin or use cold compresses",
        "Drink cool water frequently",
        "Seek medical attention if symptoms persist",
      ];

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <Animated.View style={[styles.iconContainer, pulseStyle]}>
        <View style={[styles.alertIconCircle, { backgroundColor: `${primaryColor}30` }]}>
          <Feather name="alert-octagon" size={64} color={primaryColor} />
        </View>
      </Animated.View>

      <ThemedText type="h1" style={[styles.alertTitle, { color: primaryColor }]}>
        {isHypothermia ? "HYPOTHERMIA DETECTED" : "HYPERTHERMIA DETECTED"}
      </ThemedText>

      <View style={styles.temperatureContainer}>
        <ThemedText style={[styles.temperatureText, { color: "#FFFFFF" }]}>
          {getFormattedTemperature(temperature)}
        </ThemedText>
        <ThemedText type="body" style={[styles.temperatureLabel, { color: "rgba(255,255,255,0.7)" }]}>
          Current Body Temperature
        </ThemedText>
      </View>

      <View style={styles.stepsContainer}>
        <ThemedText type="headline" style={[styles.stepsTitle, { color: "#FFFFFF" }]}>
          Emergency Action Steps:
        </ThemedText>
        {emergencySteps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={[styles.stepNumber, { backgroundColor: primaryColor }]}>
              <ThemedText type="small" style={{ color: "#FFFFFF", fontWeight: "600" }}>
                {index + 1}
              </ThemedText>
            </View>
            <ThemedText type="body" style={[styles.stepText, { color: "#FFFFFF" }]}>
              {step}
            </ThemedText>
          </View>
        ))}
      </View>

      <View style={[styles.buttonsContainer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Pressable
          onPress={handleEmergencyCall}
          style={({ pressed }) => [
            styles.emergencyButton,
            {
              backgroundColor: "#FF3B30",
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Feather name="phone" size={20} color="#FFFFFF" />
          <ThemedText type="headline" style={{ color: "#FFFFFF" }}>
            Call Emergency Services
          </ThemedText>
        </Pressable>

        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.understandButton,
            {
              backgroundColor: "rgba(255,255,255,0.15)",
              borderColor: "rgba(255,255,255,0.3)",
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "600" }}>
            I Understand
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.lg,
  },
  iconContainer: {
    alignItems: "center",
    marginTop: Spacing["2xl"],
  },
  alertIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  alertTitle: {
    textAlign: "center",
    marginTop: Spacing.xl,
    fontSize: 24,
    letterSpacing: 1,
  },
  temperatureContainer: {
    alignItems: "center",
    marginTop: Spacing.xl,
  },
  temperatureText: {
    fontSize: 64,
    fontWeight: "700",
  },
  temperatureLabel: {},
  stepsContainer: {
    marginTop: Spacing["2xl"],
    gap: Spacing.md,
  },
  stepsTitle: {
    marginBottom: Spacing.sm,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    flex: 1,
  },
  buttonsContainer: {
    marginTop: "auto",
    gap: Spacing.md,
  },
  emergencyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  understandButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
});
