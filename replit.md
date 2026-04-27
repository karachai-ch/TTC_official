# TTC - Temperature Tracking & Control

A mobile temperature monitoring app built with Expo React Native that connects to real Bluetooth BLE skin sensors, uses AI to evaluate body temperature for hypothermia and hyperthermia detection, provides real-time alerts with emergency contact notifications, and displays a cooldown timer until safe temperature levels.

## Project Overview

TTC monitors body temperature in real-time using Bluetooth Low Energy (BLE) skin sensors, providing AI-powered health evaluations and alerting users when temperatures fall outside customizable safe ranges.

### Temperature Thresholds (Customizable)
- **Hypothermia**: Below minimum safe temperature - Dangerously low
- **Safe Range**: Default 35°C - 38°C (95°F - 100.4°F) - Normal body temperature
- **Hyperthermia**: Above maximum safe temperature - Dangerously high

## Architecture

### Frontend (Expo React Native)
- **Location**: `/client`
- **Port**: 8081 (Metro bundler)
- **Key Files**:
  - `App.tsx` - Main app entry with providers (Auth, Temperature, Query)
  - `contexts/AuthContext.tsx` - Authentication state management
  - `contexts/TemperatureContext.tsx` - Temperature, thresholds, emergency contact management
  - `services/BLEService.ts` - Real Bluetooth BLE scanning and connection
  - `screens/SignInScreen.tsx` - User authentication
  - `screens/MonitorScreen.tsx` - Main monitoring dashboard
  - `screens/SensorPairingScreen.tsx` - Real BLE device pairing
  - `screens/HistoryScreen.tsx` - Temperature history
  - `screens/AlertsScreen.tsx` - Alert management
  - `screens/ProfileScreen.tsx` - User settings, emergency contact, thresholds
  - `navigation/RootStackNavigator.tsx` - Auth-protected navigation

### Backend (Express)
- **Location**: `/server`
- **Port**: 5000
- **Key Files**:
  - `index.ts` - Express server entry
  - `routes.ts` - API endpoints including AI analysis

### API Endpoints
- `GET /api/health` - Health check
- `POST /api/analyze-temperature` - AI-powered temperature analysis using OpenAI

## Features

1. **User Authentication**
   - Email/password sign up and sign in
   - Secure credential storage with expo-secure-store
   - Session persistence

2. **Real Bluetooth BLE Sensor Connection (nRF Connect Compatible)**
   - Real device scanning using react-native-ble-plx
   - BLE device discovery and connection
   - Supports Health Thermometer Service (HTS) UUID 0x1809
   - Supports Nordic UART Service for custom data
   - Parses IEEE 11073 float format for standard HTS
   - In-app setup guide for nRF Connect
   - Open Bluetooth settings from app

3. **Real-time Temperature Monitoring**
   - Color-coded gauge (green/yellow/red)
   - Live temperature display
   - Status indicators

4. **Customizable Temperature Thresholds**
   - User-configurable min/max safe temperatures
   - Default: 35°C min, 38°C max
   - Settings accessible from Profile screen

5. **Emergency Contact Alerts**
   - Assign emergency contact with name and phone
   - SMS alerts sent when temperature goes outside safe range
   - Test alert functionality
   - Falls back to phone call if SMS unavailable

6. **AI Health Analysis**
   - Uses OpenAI GPT model for temperature evaluation
   - Provides health recommendations
   - Risk assessment

7. **Cooldown Timer**
   - Shows time since temperature became abnormal
   - Only appears when temperature is outside safe range

8. **Alert System**
   - Temperature alerts (hypothermia/hyperthermia)
   - Connection alerts
   - Alert history with timestamps

## Running the App

```bash
npm run all:dev
```

This starts both the Expo development server (port 8081) and Express backend (port 5000).

## Building for iOS (Development Build)

Since this app uses native modules (react-native-ble-plx for Bluetooth), it requires a development build to run on physical devices:

1. Install EAS CLI: `npm install -g eas-cli`
2. Configure build: `eas build:configure`
3. Build for iOS: `eas build --platform ios --profile development`
4. Install the resulting .ipa on your device via TestFlight or direct install

## Environment Variables

- `OPENAI_API_KEY` - Required for AI temperature analysis

## Native Dependencies

- `react-native-ble-plx` - Bluetooth Low Energy scanning and connection
- `expo-secure-store` - Secure credential storage
- `expo-sms` - SMS messaging for emergency alerts

## Design System

The app uses a medical-themed design with:
- **Primary Blue**: #0066CC (trust/medical)
- **Safe Green**: #28A745 (normal temperature)
- **Warning Yellow**: #FFC107 (borderline temperature)
- **Danger Red**: #DC3545 (abnormal temperature)

See `design_guidelines.md` for complete design specifications.
