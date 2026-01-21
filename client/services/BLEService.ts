import { Platform } from "react-native";
import { BleManager, Device, State, BleError } from "react-native-ble-plx";

export interface BLEDevice {
  id: string;
  name: string;
  rssi: number;
  localName: string | null;
}

const TEMPERATURE_SERVICE_UUID = "00001809-0000-1000-8000-00805f9b34fb";
const TEMPERATURE_CHARACTERISTIC_UUID = "00002a1c-0000-1000-8000-00805f9b34fb";

class BLEService {
  private manager: BleManager | null = null;
  private connectedDevice: Device | null = null;
  private temperatureCallback: ((temperature: number) => void) | null = null;
  private connectionStatusCallback: ((connected: boolean) => void) | null = null;

  constructor() {
    if (Platform.OS !== "web") {
      this.manager = new BleManager();
    }
  }

  async initialize(): Promise<boolean> {
    if (!this.manager) {
      console.log("BLE not available on web");
      return false;
    }

    return new Promise((resolve) => {
      this.manager!.onStateChange((state) => {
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
    if (!this.manager) {
      console.log("BLE not available");
      onScanComplete();
      return;
    }

    const state = await this.checkBluetoothState();
    if (state !== State.PoweredOn) {
      console.log("Bluetooth is not powered on");
      onScanComplete();
      return;
    }

    const discoveredDevices = new Map<string, BLEDevice>();

    this.manager.startDeviceScan(
      null,
      { allowDuplicates: false },
      (error: BleError | null, device: Device | null) => {
        if (error) {
          console.error("Scan error:", error);
          return;
        }

        if (device && (device.name || device.localName)) {
          const bleDevice: BLEDevice = {
            id: device.id,
            name: device.name || device.localName || "Unknown Device",
            rssi: device.rssi || -100,
            localName: device.localName,
          };

          if (!discoveredDevices.has(device.id)) {
            discoveredDevices.set(device.id, bleDevice);
            onDeviceFound(bleDevice);
          }
        }
      }
    );

    setTimeout(() => {
      this.stopScan();
      onScanComplete();
    }, scanDuration);
  }

  stopScan(): void {
    if (this.manager) {
      this.manager.stopDeviceScan();
    }
  }

  async connectToDevice(deviceId: string): Promise<boolean> {
    if (!this.manager) {
      return false;
    }

    try {
      this.connectedDevice = await this.manager.connectToDevice(deviceId, {
        autoConnect: true,
        timeout: 10000,
      });

      await this.connectedDevice.discoverAllServicesAndCharacteristics();

      this.connectedDevice.onDisconnected((error, device) => {
        console.log("Device disconnected:", device?.id);
        this.connectedDevice = null;
        if (this.connectionStatusCallback) {
          this.connectionStatusCallback(false);
        }
      });

      if (this.connectionStatusCallback) {
        this.connectionStatusCallback(true);
      }

      await this.startTemperatureNotifications();

      return true;
    } catch (error) {
      console.error("Connection error:", error);
      return false;
    }
  }

  private async startTemperatureNotifications(): Promise<void> {
    if (!this.connectedDevice) {
      return;
    }

    try {
      const services = await this.connectedDevice.services();
      
      for (const service of services) {
        const characteristics = await service.characteristics();
        
        for (const characteristic of characteristics) {
          if (characteristic.isNotifiable) {
            characteristic.monitor((error, char) => {
              if (error) {
                console.error("Notification error:", error);
                return;
              }

              if (char?.value && this.temperatureCallback) {
                const temperature = this.parseTemperatureValue(char.value);
                if (temperature !== null) {
                  this.temperatureCallback(temperature);
                }
              }
            });
          }
        }
      }
    } catch (error) {
      console.error("Error setting up notifications:", error);
    }
  }

  private parseTemperatureValue(base64Value: string): number | null {
    try {
      const bytes = Uint8Array.from(atob(base64Value), c => c.charCodeAt(0));
      
      if (bytes.length >= 2) {
        const rawValue = (bytes[1] << 8) | bytes[0];
        const temperature = rawValue / 100;
        
        if (temperature >= 30 && temperature <= 45) {
          return Math.round(temperature * 10) / 10;
        }
      }
      
      return null;
    } catch (error) {
      console.error("Error parsing temperature:", error);
      return null;
    }
  }

  async disconnect(): Promise<void> {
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

  setTemperatureCallback(callback: (temperature: number) => void): void {
    this.temperatureCallback = callback;
  }

  setConnectionStatusCallback(callback: (connected: boolean) => void): void {
    this.connectionStatusCallback = callback;
  }

  isConnected(): boolean {
    return this.connectedDevice !== null;
  }

  getConnectedDevice(): Device | null {
    return this.connectedDevice;
  }

  destroy(): void {
    if (this.manager) {
      this.manager.destroy();
      this.manager = null;
    }
  }
}

export const bleService = new BLEService();
export default bleService;
