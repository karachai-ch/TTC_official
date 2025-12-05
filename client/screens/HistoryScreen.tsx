import React, { useState, useMemo } from "react";
import { View, ScrollView, StyleSheet, Pressable, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Spacing, BorderRadius } from "@/constants/theme";
import { useTemperature, TemperatureReading } from "@/contexts/TemperatureContext";

type TimeRange = "today" | "week" | "month" | "all";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CHART_HEIGHT = 180;
const CHART_PADDING = 40;

function TemperatureChart({ readings }: { readings: TemperatureReading[] }) {
  const { theme } = useTheme();
  const { getFormattedTemperature, useCelsius } = useTemperature();

  if (readings.length < 2) {
    return (
      <View style={[styles.chartPlaceholder, { backgroundColor: theme.backgroundDefault }]}>
        <Feather name="bar-chart-2" size={48} color={theme.textSecondary} />
        <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
          Not enough data to display chart
        </ThemedText>
      </View>
    );
  }

  const chartWidth = SCREEN_WIDTH - Spacing.lg * 2 - Spacing.xl * 2;
  const minTemp = 33;
  const maxTemp = 40;
  const tempRange = maxTemp - minTemp;

  const getY = (temp: number) => {
    const normalized = (temp - minTemp) / tempRange;
    return CHART_HEIGHT - (normalized * (CHART_HEIGHT - CHART_PADDING * 2)) - CHART_PADDING;
  };

  const getX = (index: number) => {
    return (index / (readings.length - 1)) * (chartWidth - CHART_PADDING);
  };

  const safeMinY = getY(35);
  const safeMaxY = getY(38);

  return (
    <View style={styles.chartContainer}>
      <View style={[styles.chart, { width: chartWidth, height: CHART_HEIGHT }]}>
        <View
          style={[
            styles.safeZone,
            {
              top: safeMaxY,
              height: safeMinY - safeMaxY,
              backgroundColor: `${theme.safeGreen}20`,
            },
          ]}
        />
        <View
          style={[
            styles.thresholdLine,
            { top: safeMaxY, backgroundColor: theme.dangerRed },
          ]}
        />
        <View
          style={[
            styles.thresholdLine,
            { top: safeMinY, backgroundColor: theme.hypothermiaBlue },
          ]}
        />
        
        {readings.map((reading, index) => {
          const x = getX(index);
          const y = getY(reading.temperature);
          
          let dotColor = theme.safeGreen;
          if (reading.status === "danger") {
            dotColor = reading.temperature < 35 ? theme.hypothermiaBlue : theme.dangerRed;
          } else if (reading.status === "warning") {
            dotColor = theme.warningYellow;
          }

          return (
            <View
              key={reading.id}
              style={[
                styles.chartDot,
                {
                  left: x + CHART_PADDING / 2 - 3,
                  top: y - 3,
                  backgroundColor: dotColor,
                },
              ]}
            />
          );
        })}

        <View style={styles.chartLabels}>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {useCelsius ? "40°C" : "104°F"}
          </ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {useCelsius ? "33°C" : "91°F"}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

function ReadingItem({ reading }: { reading: TemperatureReading }) {
  const { theme } = useTheme();
  const { getFormattedTemperature } = useTemperature();

  const getStatusInfo = () => {
    switch (reading.status) {
      case "danger":
        if (reading.temperature < 35) {
          return { color: theme.hypothermiaBlue, label: "Hypothermia" };
        }
        return { color: theme.dangerRed, label: "Hyperthermia" };
      case "warning":
        return { color: theme.warningYellow, label: "Warning" };
      default:
        return { color: theme.safeGreen, label: "Safe" };
    }
  };

  const status = getStatusInfo();
  const date = new Date(reading.timestamp);

  return (
    <View style={[styles.readingItem, { borderBottomColor: theme.border }]}>
      <View style={styles.readingLeft}>
        <View style={[styles.statusDot, { backgroundColor: status.color }]} />
        <View>
          <ThemedText type="headline">{getFormattedTemperature(reading.temperature)}</ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </ThemedText>
        </View>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: `${status.color}20` }]}>
        <ThemedText type="caption" style={{ color: status.color }}>{status.label}</ThemedText>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { readings, isConnected } = useTemperature();
  const [timeRange, setTimeRange] = useState<TimeRange>("today");

  const filteredReadings = useMemo(() => {
    const now = Date.now();
    const filters: Record<TimeRange, number> = {
      today: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000,
      month: 30 * 24 * 60 * 60 * 1000,
      all: Infinity,
    };
    
    return readings.filter(r => now - r.timestamp < filters[timeRange]).reverse();
  }, [readings, timeRange]);

  const timeRanges: { key: TimeRange; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "Week" },
    { key: "month", label: "Month" },
    { key: "all", label: "All" },
  ];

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
      <View style={styles.rangeSelector}>
        {timeRanges.map((range) => (
          <Pressable
            key={range.key}
            onPress={() => setTimeRange(range.key)}
            style={[
              styles.rangeButton,
              {
                backgroundColor: timeRange === range.key ? theme.primary : theme.backgroundDefault,
              },
            ]}
          >
            <ThemedText
              type="small"
              style={{
                color: timeRange === range.key ? "#FFFFFF" : theme.text,
                fontWeight: timeRange === range.key ? "600" : "400",
              }}
            >
              {range.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <Card style={styles.chartCard}>
        <ThemedText type="headline" style={styles.chartTitle}>Temperature Trend</ThemedText>
        <TemperatureChart readings={filteredReadings.slice(0, 50).reverse()} />
      </Card>

      <View style={styles.readingsSection}>
        <ThemedText type="headline" style={styles.sectionTitle}>Recent Readings</ThemedText>
        {filteredReadings.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.backgroundDefault }]}>
            <Feather name="thermometer" size={32} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              {isConnected ? "No readings yet" : "Connect a sensor to start tracking"}
            </ThemedText>
          </View>
        ) : (
          <Card style={styles.readingsList}>
            {filteredReadings.slice(0, 20).map((reading) => (
              <ReadingItem key={reading.id} reading={reading} />
            ))}
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rangeSelector: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  rangeButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  chartCard: {
    padding: Spacing.lg,
  },
  chartTitle: {
    marginBottom: Spacing.md,
  },
  chartContainer: {
    alignItems: "center",
  },
  chart: {
    position: "relative",
    overflow: "hidden",
  },
  chartPlaceholder: {
    height: CHART_HEIGHT,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  safeZone: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  thresholdLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
  },
  chartDot: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chartLabels: {
    position: "absolute",
    right: 0,
    top: CHART_PADDING - 8,
    bottom: CHART_PADDING - 8,
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  readingsSection: {
    gap: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.xs,
  },
  emptyState: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  readingsList: {
    padding: 0,
    overflow: "hidden",
  },
  readingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  readingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusBadge: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.xs,
  },
});
