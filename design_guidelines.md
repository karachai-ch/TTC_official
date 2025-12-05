# Bluetooth Temperature Monitor - Design Guidelines

## Architecture Decisions

### Authentication
**Auth Required** - Health data sync and AI analysis require backend integration.

**Implementation:**
- SSO with Apple Sign-In (iOS) and Google Sign-In (Android)
- Auth screens include:
  - Welcome screen with app benefits and sensor pairing preview
  - Login/signup with SSO buttons
  - Privacy policy & terms of service links (placeholder URLs)
- Profile screen includes:
  - User avatar (generate 3 medical-themed preset avatars: simple silhouettes with health cross motifs)
  - Display name
  - Emergency contact field
  - Units preference (Celsius/Fahrenheit)
  - Notification settings
  - Account management (logout with confirmation, delete account nested under Settings > Account > Delete with double confirmation)

### Navigation
**Tab Navigation** (4 tabs with floating action button for sensor pairing)

1. **Monitor Tab** (Home) - Real-time temperature monitoring
2. **History Tab** - Temperature trends and logs
3. **Floating Action Button** - Connect/Pair Sensor (center)
4. **Alerts Tab** - Alert history and emergency info
5. **Profile Tab** - Settings and account management

### Screen Specifications

#### 1. Monitor Screen (Home Tab)
**Purpose:** Real-time temperature monitoring and status display

**Layout:**
- Transparent header with sensor connection status indicator (right button)
- Scrollable main content
- Top safe area inset: `headerHeight + Spacing.xl`
- Bottom safe area inset: `tabBarHeight + Spacing.xl`

**Components:**
- Large circular temperature gauge (center, 60% screen width)
  - Current temperature in large typography
  - Color-coded ring: green (safe), yellow (warning), red (danger)
  - Animated pulse effect when in danger zone
- Status card below gauge showing:
  - Status text: "Safe", "Warning: Hypothermia Risk", "Danger: Hyperthermia Detected"
  - Icon: checkmark circle (safe), alert triangle (warning), alert octagon (danger)
- Cooldown timer card (only visible when temperature is unsafe)
  - Large countdown display
  - Progress bar showing time to safe level
  - "Return to Safety" label
- Quick stats row: time at current temp, last reading timestamp

#### 2. History Screen
**Purpose:** View temperature trends and historical data

**Layout:**
- Default navigation header with title "History"
- Search bar in header for filtering by date
- Scrollable list content
- Top safe area inset: `Spacing.xl`
- Bottom safe area inset: `tabBarHeight + Spacing.xl`

**Components:**
- Line graph showing 24-hour temperature trend (scrollable horizontally for longer periods)
- Horizontal threshold lines at 35°C and 38°C
- Shaded danger zones (below 35°C in blue, above 38°C in red)
- Date range selector (Today, Week, Month, All)
- List of temperature events with timestamp, duration, and severity badge

#### 3. Sensor Pairing Modal
**Purpose:** Connect to Bluetooth skin sensor

**Layout:**
- Native modal presentation (slides up from bottom)
- Custom header with "Cancel" button (left)
- Non-scrollable content (centered)
- Bottom safe area inset: `insets.bottom + Spacing.xl`

**Components:**
- Large Bluetooth icon with scanning animation
- "Searching for sensors..." text
- List of discovered devices (appears after scanning)
- Each device row shows: device name, signal strength indicator
- "Connect" button for each device
- "Scan Again" button at bottom

#### 4. Alert Screen
**Purpose:** View alert history and emergency guidance

**Layout:**
- Default navigation header with title "Alerts"
- Scrollable list content
- Top safe area inset: `Spacing.xl`
- Bottom safe area inset: `tabBarHeight + Spacing.xl`

**Components:**
- Emergency guidance card (always visible at top)
  - Hypothermia recommendations (warm fluids, blankets, seek medical help)
  - Hyperthermia recommendations (hydration, cooling, rest, seek medical help)
- Alert history list with cards showing:
  - Alert type icon and title
  - Timestamp
  - Duration
  - Peak/lowest temperature reached
  - Swipe to dismiss old alerts

#### 5. Active Alert Overlay
**Purpose:** Critical temperature warning

**Layout:**
- Full-screen modal overlay (appears over any screen)
- Dismissible with "I Understand" button
- Non-scrollable, centered content

**Components:**
- Large alert icon (animated pulse)
- Bold alert title: "HYPOTHERMIA DETECTED" or "HYPERTHERMIA DETECTED"
- Current temperature reading (very large)
- Emergency action steps (numbered list)
- "Call Emergency Services" button (prominent, red)
- "I Understand" button to dismiss

## Design System

### Color Palette
**Primary Colors:**
- Primary Blue: `#0066CC` (trust, medical)
- Background: `#FFFFFF` (light mode), `#000000` (dark mode)
- Surface: `#F5F5F5` (light mode), `#1C1C1E` (dark mode)

**Status Colors:**
- Safe Green: `#34C759`
- Warning Yellow: `#FFCC00`
- Danger Red: `#FF3B30`
- Hypothermia Blue: `#007AFF`

**Neutral Colors:**
- Text Primary: `#000000` (light), `#FFFFFF` (dark)
- Text Secondary: `#8E8E93`
- Border: `#C7C7CC`

### Typography
- **Large Title:** 34pt, Bold (temperature readings)
- **Title 1:** 28pt, Bold (screen titles)
- **Headline:** 17pt, Semibold (card headers)
- **Body:** 17pt, Regular (main content)
- **Callout:** 16pt, Regular (secondary info)
- **Caption:** 12pt, Regular (timestamps)

### Visual Design
- **Icons:** Use Feather icons from @expo/vector-icons
  - thermometer (temperature)
  - bluetooth (connection)
  - alert-triangle (warning)
  - alert-octagon (danger)
  - check-circle (safe status)
  - activity (monitoring)
- **Cards:** 16pt corner radius, subtle border (1px, Border color), no shadow for static cards
- **Floating Action Button:** 
  - 56pt diameter circle
  - Primary Blue background
  - White bluetooth icon
  - Shadow: offset (0, 2), opacity 0.10, radius 2
- **Temperature Gauge:**
  - Circular progress indicator
  - 8pt stroke width
  - Smooth color transitions between zones
  - Animated when values update
- **Alerts:** Use iOS/Android native alert dialogs for confirmations

### Critical Assets
1. **Medical Avatar Set** (3 variations):
   - Simple illustrated silhouettes with subtle health cross or heartbeat motif
   - Neutral, professional aesthetic
   - Size: 200x200px
2. **Empty State Illustrations:**
   - "No sensor connected" - minimalist Bluetooth symbol with dashed connection lines
   - "No alerts" - peaceful checkmark with temperature symbol
   - Size: 120x120px, monochromatic using Primary Blue

### Interaction Design
- All touchable components have 0.6 opacity on press
- Temperature gauge pulses (scale 1.0 to 1.05) every 2 seconds when in danger zone
- Cooldown timer updates every second with smooth number transitions
- Alert modal slides up with spring animation
- List items have subtle press feedback (light gray highlight)
- Sensor connection status indicator blinks when connecting

### Accessibility
- Minimum touch target: 44x44pt (iOS), 48x48dp (Android)
- Color is never the only indicator (use icons + text + color)
- VoiceOver/TalkBack labels for all interactive elements
- Temperature gauge announces status changes
- High contrast mode support for danger/warning states
- Dynamic type support for all text (limit large title to 3 lines max)
- Haptic feedback on critical alerts (vibration pattern)