import { Platform } from "react-native";
import { BleManager, Device, State, BleError, Characteristic } from "react-native-ble-plx";

export interface BLEDevice {
  id: string;
  name: string;
  rssi: number;
  localName: string | null;
  serviceUUIDs: string[] | null;
  isTTCSensor: boolean;
}

const HEALTH_THERMOMETER_SERVICE = "00001809-0000-1000-8000-00805f9b34fb";
const TEMPERATURE_MEASUREMENT_CHAR = "00002a1c-0000-1000-8000-00805f9b34fb";
const TEMPERATURE_TYPE_CHAR = "00002a1d-0000-1000-8000-00805f9b34fb";
const INTERMEDIATE_TEMPERATURE_CHAR = "00002a1e-0000-1000-8000-00805f9b34fb";

const NRF_UART_SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const NRF_UART_TX_CHAR = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

const SIMULATED_DEVICES: BLEDevice[] = [
  {
    id: "sim-ttc-sensor-01",
    name: "TTC sensor (Demo)",
    rssi: -45,
    localName: "TTC sensor (Demo)",
    serviceUUIDs: [HEALTH_THERMOMETER_SERVICE],
    isTTCSensor: true,
  },
  {
    id: "sim-wrist-sensor-02",
    name: "Demo Wrist Sensor",
    rssi: -62,
    localName: "Demo Wrist Sensor",
    serviceUUIDs: [HEALTH_THERMOMETER_SERVICE],
    isTTCSensor: false,
  },
  {
    id: "sim-forehead-sensor-03",
    name: "Demo Forehead Sensor",
    rssi: -71,
    localName: "Demo Forehead Sensor",
    serviceUUIDs: [HEALTH_THERMOMETER_SERVICE],
    isTTCSensor: false,
  },
];

const isSimulatedDeviceId = (id: string) => id.startsWith("sim-");

type SimMode = "normal" | "hypothermia" | "hyperthermia" | "drift";

class BLEService {
  private manager: BleManager | null = null;
  private connectedDevice: Device | null = null;
  private temperatureCallback: ((temperature: number) => void) | null = null;
  private connectionStatusCallback: ((connected: boolean) => void) | null = null;
  private monitorSubscription: any = null;

  private simulatedConnectedId: string | null = null;
  private simulationInterval: ReturnType<typeof setInterval> | null = null;
  private simulatedTemp: number = 36.7;
  private simulationMode: SimMode = "drift";

  constructor() {
    if (Platform.OS !== "web") {
      this.manager = new BleManager();
    }
  }

  setSimulationMode(mode: SimMode): void {
    this.simulationMode = mode;
  }

  getSimulatedDevices(): BLEDevice[] {
    return SIMULATED_DEVICES;
  }

  async initialize(): Promise<boolean> {
    if (!this.manager) {
      console.log("BLE not available on web");
      return false;
    }

    return new Promise((resolve) => {
      this.manager!.onStateChange((state) => {
        console.log("BLE State:", state);
        if (state === State.PoweredOn) {
          resolve(true);
        }
      }, true);

      setTimeout(() => resolve(false), 5000);
    });
  }

  async checkBluetoothState(): Promise<State> {
    if (!this.manager) {
      return State.Unsupported;
    }
    return await this.manager.state();
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === "web") {
      return false;
    }

    try {
      const state = await this.checkBluetoothState();
      return state === State.PoweredOn;
    } catch (error) {
      console.error("Error checking Bluetooth state:", error);
      return false;
    }
  }

  async startScan(
    onDeviceFound: (device: BLEDevice) => void,
    onScanComplete: () => void,
    scanDuration: number = 10000
  ): Promise<void> {
    SIMULATED_DEVICES.forEach((device, index) => {
      setTimeout(() => onDeviceFound(device), 400 + index * 350);
    });

    if (!this.manager) {
      console.log("BLE not available, returning simulated devices only");
      setTimeout(() => onScanComplete(), Math.min(scanDuration, 2000));
      return;
    }

    const state = await this.checkBluetoothState();
    if (state !== State.PoweredOn) {
      console.log("Bluetooth is not powered on, current state:", state);
      setTimeout(() => onScanComplete(), Math.min(scanDuration, 2000));
      return;
    }

    console.log("Starting BLE scan...");
    const discoveredDevices = new Map<string, BLEDevice>();

    this.manager.startDeviceScan(
      null,
      { allowDuplicates: false },
      (error: BleError | null, device: Device | null) => {
        if (error) {
          console.error("Scan error:", error);
          return;
        }

        if (device) {
          const deviceName = device.name || device.localName;
          
          if (deviceName || device.serviceUUIDs?.length) {
            const bleDevice: BLEDevice = {
              id: device.id,
              name: deviceName || `Device ${device.id.slice(-6)}`,
              rssi: device.rssi || -100,
              localName: device.localName,
              serviceUUIDs: device.serviceUUIDs,
              isTTCSensor: this.isTTCSensor(deviceName),
            };

            if (!discoveredDevices.has(device.id)) {
              console.log("Found device:", bleDevice.name, "isTTC:", bleDevice.isTTCSensor, "Services:", device.serviceUUIDs);
              discoveredDevices.set(device.id, bleDevice);
              onDeviceFound(bleDevice);
            }
          }
        }
      }
    );

    setTimeout(() => {
      this.stopScan();
      console.log("Scan complete, found", discoveredDevices.size, "devices");
      onScanComplete();
    }, scanDuration);
  }

  stopScan(): void {
    if (this.manager) {
      this.manager.stopDeviceScan();
    }
  }

  async connectToDevice(deviceId: string): Promise<boolean> {
    if (isSimulatedDeviceId(deviceId)) {
      return this.connectToSimulatedDevice(deviceId);
    }

    if (!this.manager) {
      return false;
    }

    try {
      console.log("Connecting to device:", deviceId);
      
      this.connectedDevice = await this.manager.connectToDevice(deviceId, {
        autoConnect: false,
        timeout: 15000,
      });

      console.log("Connected, discovering services...");
      await this.connectedDevice.discoverAllServicesAndCharacteristics();

      const services = await this.connectedDevice.services();
      console.log("Discovered services:", services.map(s => s.uuid));

      this.connectedDevice.onDisconnected((error, device) => {
        console.log("Device disconnected:", device?.id, error?.message);
        this.connectedDevice = null;
        if (this.monitorSubscription) {
          this.monitorSubscription.remove();
          this.monitorSubscription = null;
        }
        if (this.connectionStatusCallback) {
          this.connectionStatusCallback(false);
        }
      });

      if (this.connectionStatusCallback) {
        this.connectionStatusCallback(true);
      }

      await this.setupTemperatureNotifications();

      return true;
    } catch (error: any) {
      console.error("Connection error:", error?.message || error);
      return false;
    }
  }

  private async setupTemperatureNotifications(): Promise<void> {
    if (!this.connectedDevice) {
      return;
    }

    try {
      const services = await this.connectedDevice.services();
      
      for (const service of services) {
        const serviceUUID = service.uuid.toLowerCase();
        console.log("Checking service:", serviceUUID);
        
        const characteristics = await service.characteristics();
        console.log("  Characteristics:", characteristics.map(c => ({
          uuid: c.uuid,
          isNotifiable: c.isNotifiable,
          isReadable: c.isReadable,
          isIndicatable: c.isIndicatable,
        })));
        
        for (const characteristic of characteristics) {
          const charUUID = characteristic.uuid.toLowerCase();
          
          const isHTSTemperature = charUUID.includes("2a1c") || charUUID.includes("2a1e");
          const isNRFUART = charUUID.includes("6e400003");
          const isNotifiableOrIndicatable = characteristic.isNotifiable || characteristic.isIndicatable;
          
          if (isNotifiableOrIndicatable && (isHTSTemperature || isNRFUART || serviceUUID.includes("1809"))) {
            console.log("Setting up notifications for:", charUUID);
            
            this.monitorSubscription = characteristic.monitor((error, char) => {
              if (error) {
                console.error("Notification error:", error.message);
                return;
              }

              if (char?.value) {
                console.log("Received data:", char.value);
                const temperature = this.parseTemperatureData(char.value, charUUID);
                if (temperature !== null && this.temperatureCallback) {
                  console.log("Parsed temperature:", temperature);
                  this.temperatureCallback(temperature);
                }
              }
            });
            
            return;
          }
        }
      }

      console.log("No standard temperature characteristic found, monitoring all notifiable characteristics...");
      await this.monitorAllNotifiableCharacteristics();
      
    } catch (error: any) {
      console.error("Error setting up notifications:", error?.message || error);
    }
  }

  private async monitorAllNotifiableCharacteristics(): Promise<void> {
    if (!this.connectedDevice) return;

    const services = await this.connectedDevice.services();
    
    for (const service of services) {
      const characteristics = await service.characteristics();
      
      for (const characteristic of characteristics) {
        if (characteristic.isNotifiable || characteristic.isIndicatable) {
          console.log("Monitoring characteristic:", characteristic.uuid);
          
          characteristic.monitor((error, char) => {
            if (error) {
              console.error("Monitor error for", characteristic.uuid, ":", error.message);
              return;
            }

            if (char?.value && this.temperatureCallback) {
              const temperature = this.parseTemperatureData(char.value, char.uuid);
              if (temperature !== null) {
                console.log("Temperature from", char.uuid, ":", temperature);
                this.temperatureCallback(temperature);
              }
            }
          });
        }
      }
    }
  }

  private parseTemperatureData(base64Value: string, characteristicUUID: string): number | null {
    try {
      const bytes = Uint8Array.from(atob(base64Value), c => c.charCodeAt(0));
      console.log("Raw bytes:", Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join(' '));

      if (characteristicUUID.toLowerCase().includes("2a1c") || 
          characteristicUUID.toLowerCase().includes("2a1e")) {
        return this.parseHTSTemperature(bytes);
      }

      if (characteristicUUID.toLowerCase().includes("6e400003")) {
        return this.parseUARTTemperature(bytes);
      }

      return this.parseGenericTemperature(bytes);
    } catch (error) {
      console.error("Error parsing temperature:", error);
      return null;
    }
  }

  private parseHTSTemperature(bytes: Uint8Array): number | null {
    if (bytes.length < 5) {
      console.log("HTS data too short:", bytes.length);
      return null;
    }

    const flags = bytes[0];
    const isFahrenheit = (flags & 0x01) !== 0;

    const mantissa = (bytes[1] | (bytes[2] << 8) | (bytes[3] << 16));
    const signedMantissa = mantissa > 0x7FFFFF ? mantissa - 0x1000000 : mantissa;
    const exponent = bytes[4] > 127 ? bytes[4] - 256 : bytes[4];
    
    let temperature = signedMantissa * Math.pow(10, exponent);
    
    if (isFahrenheit) {
      temperature = (temperature - 32) * 5 / 9;
    }

    console.log("HTS parsed - Mantissa:", signedMantissa, "Exp:", exponent, "Temp:", temperature);

    if (temperature >= 20 && temperature <= 50) {
      return Math.round(temperature * 10) / 10;
    }

    return null;
  }

  private parseUARTTemperature(bytes: Uint8Array): number | null {
    try {
      const text = new TextDecoder().decode(bytes).trim();
      console.log("UART text:", text);
      
      const match = text.match(/[\d.]+/);
      if (match) {
        const temp = parseFloat(match[0]);
        if (temp >= 20 && temp <= 50) {
          return Math.round(temp * 10) / 10;
        }
      }
    } catch (e) {
      console.log("UART parse failed, trying binary");
    }
    
    return this.parseGenericTemperature(bytes);
  }

  private parseGenericTemperature(bytes: Uint8Array): number | null {
    try {
      const text = new TextDecoder().decode(bytes).trim();
      const match = text.match(/[\d.]+/);
      if (match) {
        const temp = parseFloat(match[0]);
        if (temp >= 20 && temp <= 50) {
          return Math.round(temp * 10) / 10;
        }
      }
    } catch (e) {}

    if (bytes.length >= 2) {
      const value16 = bytes[0] | (bytes[1] << 8);
      const temp = value16 / 100;
      if (temp >= 20 && temp <= 50) {
        return Math.round(temp * 10) / 10;
      }

      const tempDirect = value16 / 10;
      if (tempDirect >= 20 && tempDirect <= 50) {
        return Math.round(tempDirect * 10) / 10;
      }
    }

    if (bytes.length >= 1) {
      const temp = bytes[0] / 2;
      if (temp >= 20 && temp <= 50) {
        return Math.round(temp * 10) / 10;
      }
    }

    return null;
  }

  async disconnect(): Promise<void> {
    if (this.simulatedConnectedId) {
      this.stopSimulation();
      this.simulatedConnectedId = null;
      if (this.connectionStatusCallback) {
        this.connectionStatusCallback(false);
      }
      return;
    }

    if (this.monitorSubscription) {
      this.monitorSubscription.remove();
      this.monitorSubscription = null;
    }

    if (this.connectedDevice) {
      try {
        await this.connectedDevice.cancelConnection();
      } catch (error) {
        console.error("Disconnect error:", error);
      }
      this.connectedDevice = null;
    }
    
    if (this.connectionStatusCallback) {
      this.connectionStatusCallback(false);
    }
  }

  private async connectToSimulatedDevice(deviceId: string): Promise<boolean> {
    console.log("Connecting to simulated device:", deviceId);
    this.simulatedConnectedId = deviceId;
    this.simulatedTemp = 36.7;

    if (this.connectionStatusCallback) {
      this.connectionStatusCallback(true);
    }

    if (this.temperatureCallback) {
      this.temperatureCallback(this.simulatedTemp);
    }

    this.startSimulation();
    return true;
  }

  private startSimulation(): void {
    this.stopSimulation();
    this.simulationInterval = setInterval(() => {
      this.simulatedTemp = this.computeNextSimulatedTemp(this.simulatedTemp);
      const rounded = Math.round(this.simulatedTemp * 10) / 10;
      if (this.temperatureCallback) {
        this.temperatureCallback(rounded);
      }
    }, 2000);
  }

  private stopSimulation(): void {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
  }

  private computeNextSimulatedTemp(current: number): number {
    const noise = (Math.random() - 0.5) * 0.2;
    let target = 36.7;

    switch (this.simulationMode) {
      case "hypothermia":
        target = 33.5;
        break;
      case "hyperthermia":
        target = 39.5;
        break;
      case "normal":
        target = 36.7;
        break;
      case "drift":
      default:
        const t = Date.now() / 60000;
        target = 36.7 + Math.sin(t) * 2.2;
        break;
    }

    const next = current + (target - current) * 0.15 + noise;
    return Math.max(30, Math.min(42, next));
  }

  setTemperatureCallback(callback: (temperature: number) => void): void {
    this.temperatureCallback = callback;
  }

  setConnectionStatusCallback(callback: (connected: boolean) => void): void {
    this.connectionStatusCallback = callback;
  }

  private isTTCSensor(name: string | null | undefined): boolean {
    if (!name) return false;
    const lowerName = name.toLowerCase();
    return lowerName.includes("ttc") || lowerName.includes("temp") || lowerName.includes("thermo");
  }

  isConnected(): boolean {
    return this.connectedDevice !== null || this.simulatedConnectedId !== null;
  }

  getConnectedDevice(): Device | null {
    return this.connectedDevice;
  }

  destroy(): void {
    this.stopSimulation();
    if (this.monitorSubscription) {
      this.monitorSubscription.remove();
    }
    if (this.manager) {
      this.manager.destroy();
      this.manager = null;
    }
  }
}

export const bleService = new BLEService();
export default bleService;
