import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Platform, Linking } from "react-native";
import bleService, { BLEDevice } from "@/services/BLEService";

export type TemperatureStatus = "safe" | "warning" | "danger";
export type AlertType = "hypothermia" | "hyperthermia" | null;

export interface TemperatureReading {
  id: string;
  temperature: number;
  timestamp: number;
  status: TemperatureStatus;
}

export interface Alert {
  id: string;
  type: "hypothermia" | "hyperthermia";
  temperature: number;
  timestamp: number;
  duration: number;
  peakTemperature: number;
  dismissed: boolean;
}

interface TemperatureContextType {
  isConnected: boolean;
  currentTemperature: number | null;
  temperatureStatus: TemperatureStatus;
  alertType: AlertType;
  readings: TemperatureReading[];
  alerts: Alert[];
  cooldownSeconds: number;
  useCelsius: boolean;
  aiRecommendation: string | null;
  isAnalyzing: boolean;
  isScanning: boolean;
  discoveredDevices: BLEDevice[];
  bluetoothEnabled: boolean;
  connectSensor: (deviceId?: string) => Promise<boolean>;
  disconnectSensor: () => void;
  startScanning: () => Promise<void>;
  stopScanning: () => void;
  openBluetoothSettings: () => void;
  setUseCelsius: (value: boolean) => void;
  dismissAlert: (alertId: string) => void;
  clearAlerts: () => void;
  getFormattedTemperature: (temp: number) => string;
}

const TemperatureContext = createContext<TemperatureContextType | null>(null);

const STORAGE_KEYS = {
  READINGS: "@thermoguard/readings",
  ALERTS: "@thermoguard/alerts",
  USE_CELSIUS: "@thermoguard/use_celsius",
};

const SAFE_MIN = 35;
const SAFE_MAX = 38;
const WARNING_BUFFER = 0.5;

function getTemperatureStatus(temp: number): TemperatureStatus {
  if (temp < SAFE_MIN - WARNING_BUFFER || temp > SAFE_MAX + WARNING_BUFFER) {
    return "danger";
  }
  if (temp < SAFE_MIN || temp > SAFE_MAX) {
    return "warning";
  }
  return "safe";
}

function getAlertType(temp: number): AlertType {
  if (temp < SAFE_MIN) return "hypothermia";
  if (temp > SAFE_MAX) return "hyperthermia";
  return null;
}

export function TemperatureProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [currentTemperature, setCurrentTemperature] = useState<number | null>(null);
  const [readings, setReadings] = useState<TemperatureReading[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [useCelsius, setUseCelsiusState] = useState(true);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState<BLEDevice[]>([]);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(false);
  
  const alertStartRef = useRef<number | null>(null);
  const peakTempRef = useRef<number | null>(null);
  const lastAnalysisRef = useRef<number>(0);

  const temperatureStatus = currentTemperature ? getTemperatureStatus(currentTemperature) : "safe";
  const alertType = currentTemperature ? getAlertType(currentTemperature) : null;

  useEffect(() => {
    loadStoredData();
    initializeBLE();

    return () => {
      bleService.destroy();
    };
  }, []);

  const initializeBLE = async () => {
    if (Platform.OS === "web") {
      return;
    }

    const initialized = await bleService.initialize();
    setBluetoothEnabled(initialized);

    bleService.setTemperatureCallback((temp) => {
      handleTemperatureUpdate(temp);
    });

    bleService.setConnectionStatusCallback((connected) => {
      setIsConnected(connected);
      if (!connected) {
        setCurrentTemperature(null);
      }
    });
  };

  const handleTemperatureUpdate = useCallback((temp: number) => {
    setCurrentTemperature(temp);
    
    const newReading: TemperatureReading = {
      id: Date.now().toString(),
      temperature: temp,
      timestamp: Date.now(),
      status: getTemperatureStatus(temp),
    };
    
    setReadings(prev => [...prev.slice(-99), newReading]);
  }, []);

  useEffect(() => {
    if (readings.length > 0) {
      AsyncStorage.setItem(STORAGE_KEYS.READINGS, JSON.stringify(readings.slice(-100)));
    }
  }, [readings]);

  useEffect(() => {
    if (alerts.length > 0) {
      AsyncStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
    }
  }, [alerts]);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEYS.USE_CELSIUS, JSON.stringify(useCelsius));
  }, [useCelsius]);

  useEffect(() => {
    if (alertType && !alertStartRef.current) {
      alertStartRef.current = Date.now();
      peakTempRef.current = currentTemperature;
      triggerHaptic();
    } else if (alertType && currentTemperature) {
      if (alertType === "hypothermia" && currentTemperature < (peakTempRef.current || 0)) {
        peakTempRef.current = currentTemperature;
      } else if (alertType === "hyperthermia" && currentTemperature > (peakTempRef.current || 0)) {
        peakTempRef.current = currentTemperature;
      }
    } else if (!alertType && alertStartRef.current && peakTempRef.current) {
      const newAlert: Alert = {
        id: Date.now().toString(),
        type: currentTemperature && currentTemperature < SAFE_MIN ? "hypothermia" : "hyperthermia",
        temperature: readings[readings.length - 1]?.temperature || 36.5,
        timestamp: alertStartRef.current,
        duration: Date.now() - alertStartRef.current,
        peakTemperature: peakTempRef.current,
        dismissed: false,
      };
      setAlerts(prev => [newAlert, ...prev]);
      alertStartRef.current = null;
      peakTempRef.current = null;
      setCooldownSeconds(0);
    }
  }, [alertType, currentTemperature]);

  useEffect(() => {
    if (alertType && alertStartRef.current) {
      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - (alertStartRef.current || 0)) / 1000);
        setCooldownSeconds(elapsed);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [alertType]);

  const triggerHaptic = async () => {
    if (Platform.OS !== "web") {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } catch (e) {}
    }
  };

  const loadStoredData = async () => {
    try {
      const [storedReadings, storedAlerts, storedCelsius] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.READINGS),
        AsyncStorage.getItem(STORAGE_KEYS.ALERTS),
        AsyncStorage.getItem(STORAGE_KEYS.USE_CELSIUS),
      ]);

      if (storedReadings) {
        setReadings(JSON.parse(storedReadings));
      }
      if (storedAlerts) {
        setAlerts(JSON.parse(storedAlerts));
      }
      if (storedCelsius !== null) {
        setUseCelsiusState(JSON.parse(storedCelsius));
      }
    } catch (error) {
      console.error("Error loading stored data:", error);
    }
  };

  const startScanning = useCallback(async () => {
    if (Platform.OS === "web") {
      return;
    }

    setIsScanning(true);
    setDiscoveredDevices([]);

    await bleService.startScan(
      (device) => {
        setDiscoveredDevices(prev => {
          if (prev.find(d => d.id === device.id)) {
            return prev;
          }
          return [...prev, device];
        });
      },
      () => {
        setIsScanning(false);
      },
      10000
    );
  }, []);

  const stopScanning = useCallback(() => {
    bleService.stopScan();
    setIsScanning(false);
  }, []);

  const connectSensor = useCallback(async (deviceId?: string): Promise<boolean> => {
    if (Platform.OS === "web") {
      return false;
    }

    if (!deviceId) {
      return false;
    }

    stopScanning();

    const connected = await bleService.connectToDevice(deviceId);
    setIsConnected(connected);
    
    return connected;
  }, [stopScanning]);

  const disconnectSensor = useCallback(() => {
    bleService.disconnect();
    setIsConnected(false);
    setCurrentTemperature(null);
  }, []);

  const openBluetoothSettings = useCallback(() => {
    if (Platform.OS === "ios") {
      Linking.openURL("App-Prefs:Bluetooth");
    } else if (Platform.OS === "android") {
      Linking.sendIntent("android.settings.BLUETOOTH_SETTINGS");
    }
  }, []);

  const setUseCelsius = useCallback((value: boolean) => {
    setUseCelsiusState(value);
  }, []);

  const dismissAlert = useCallback((alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, dismissed: true } : alert
    ));
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    AsyncStorage.removeItem(STORAGE_KEYS.ALERTS);
  }, []);

  const getFormattedTemperature = useCallback((temp: number): string => {
    if (useCelsius) {
      return `${temp.toFixed(1)}°C`;
    }
    const fahrenheit = (temp * 9/5) + 32;
    return `${fahrenheit.toFixed(1)}°F`;
  }, [useCelsius]);

  return (
    <TemperatureContext.Provider
      value={{
        isConnected,
        currentTemperature,
        temperatureStatus,
        alertType,
        readings,
        alerts,
        cooldownSeconds,
        useCelsius,
        aiRecommendation,
        isAnalyzing,
        isScanning,
        discoveredDevices,
        bluetoothEnabled,
        connectSensor,
        disconnectSensor,
        startScanning,
        stopScanning,
        openBluetoothSettings,
        setUseCelsius,
        dismissAlert,
        clearAlerts,
        getFormattedTemperature,
      }}
    >
      {children}
    </TemperatureContext.Provider>
  );
}

export function useTemperature() {
  const context = useContext(TemperatureContext);
  if (!context) {
    throw new Error("useTemperature must be used within a TemperatureProvider");
  }
  return context;
}
