# TTC - Temperature Tracking & Control

A mobile temperature monitoring app built with Expo React Native that connects to Bluetooth skin sensors, uses AI to evaluate body temperature for hypothermia and hyperthermia detection, provides real-time alerts, and displays a cooldown timer until safe temperature levels.

## Project Overview

TTC monitors body temperature in real-time using Bluetooth skin sensors, providing AI-powered health evaluations and alerting users when temperatures fall outside safe ranges.

### Temperature Thresholds
- **Hypothermia**: Below 35°C (95°F) - Dangerously low
- **Safe Range**: 35°C - 38°C (95°F - 100.4°F) - Normal body temperature
- **Hyperthermia**: Above 38°C (100.4°F) - Dangerously high

## Architecture

### Frontend (Expo React Native)
- **Location**: `/client`
- **Port**: 8081 (Metro bundler)
- **Key Files**:
  - `App.tsx` - Main app entry with providers
  - `contexts/TemperatureContext.tsx` - Temperature state management
  - `screens/MonitorScreen.tsx` - Main monitoring dashboard
  - `screens/SensorPairingScreen.tsx` - Bluetooth sensor pairing
  - `screens/HistoryScreen.tsx` - Temperature history
  - `screens/AlertsScreen.tsx` - Alert management
  - `screens/ProfileScreen.tsx` - User settings
  - `navigation/MainTabNavigator.tsx` - Bottom tab navigation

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

1. **Real-time Temperature Monitoring**
   - Color-coded gauge (green/yellow/red)
   - Live temperature display
   - Status indicators

2. **Simulated Bluetooth Sensor Connection**
   - Device discovery
   - Connection management
   - Realistic temperature simulation

3. **AI Health Analysis**
   - Uses OpenAI GPT model for temperature evaluation
   - Provides health recommendations
   - Risk assessment

4. **Cooldown Timer**
   - Shows time until safe temperature
   - Only appears when temperature is abnormal

5. **Alert System**
   - Temperature alerts
   - Connection alerts
   - Alert history

## Running the App

```bash
npm run all:dev
```

This starts both the Expo development server (port 8081) and Express backend (port 5000).

## Environment Variables

- `OPENAI_API_KEY` - Required for AI temperature analysis

## Design System

The app uses a medical-themed design with:
- **Primary Blue**: #0066CC (trust/medical)
- **Safe Green**: #28A745 (normal temperature)
- **Warning Yellow**: #FFC107 (borderline temperature)
- **Danger Red**: #DC3545 (abnormal temperature)

See `design_guidelines.md` for complete design specifications.
