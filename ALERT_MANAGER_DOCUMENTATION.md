# Alert Manager - Unified Alert Controller

## 🎯 Overview

The AlertManager is a centralized alert controller that prevents interference between different alert types (drowsiness and distraction detection). It ensures only one alert plays at a time with proper priority handling and queuing.

---

## ❌ Problem Solved

**Before AlertManager:**
- Drowsiness alerts and distraction alerts could play simultaneously
- Alerts would interrupt each other causing audio chaos
- No priority system - both alerts competed for audio output
- Voice synthesis conflicts caused garbled or skipped messages
- No coordination between different detection systems

**After AlertManager:**
- ✅ Only one alert plays at a time
- ✅ Drowsiness alerts have higher priority (10 vs 5)
- ✅ Lower priority alerts are queued or dropped
- ✅ Automatic cooldown period between alerts (2 seconds)
- ✅ Clean stop/start with no audio artifacts
- ✅ Comprehensive debug logging

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    AlertManager                         │
│                  (Singleton Instance)                   │
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │  Priority System                                  │ │
│  │  • Drowsiness: Priority 10 (HIGHEST)             │ │
│  │  • Distraction: Priority 5                       │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │  Alert Queue                                      │ │
│  │  • Max size: 2 alerts                            │ │
│  │  • Auto-play after current alert finishes        │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │  Playback Modes                                   │ │
│  │  • Voice (Speech Synthesis)                      │ │
│  │  • Sound (Web Audio API beep)                    │ │
│  │  • Vibration (Vibration API)                     │ │
│  │  • All (Combined)                                │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
           ▲                              ▲
           │                              │
           │                              │
    ┌──────┴───────┐            ┌────────┴─────────┐
    │  Drowsiness  │            │   Distraction    │
    │  Detection   │            │    Detection     │
    │ (Priority 10)│            │  (Priority 5)    │
    └──────────────┘            └──────────────────┘
```

---

## 🔑 Key Features

### 1. **Priority-Based System**

```typescript
PRIORITY = {
  drowsiness: 10,  // HIGHEST - Can interrupt anything
  distraction: 5   // Lower - Will be queued if drowsiness is active
}
```

- Higher priority alerts can interrupt lower priority alerts
- Lower priority alerts are queued or dropped
- Ensures critical alerts (drowsiness) are never blocked

### 2. **Single Active Alert**

```typescript
private isAlertActive: boolean = false;
private currentAlert: AlertRequest | null = null;
```

- Only one alert can play at a time
- New alerts are checked against current alert
- Prevents audio overlap and confusion

### 3. **Alert Queuing**

```typescript
private alertQueue: AlertRequest[] = [];
maxQueueSize: 2
```

- Lower priority alerts are queued when high priority is active
- Queue is processed automatically after current alert finishes
- Maximum 2 queued alerts to prevent backlog

### 4. **Cooldown Period**

```typescript
cooldownPeriod: 2000 // 2 seconds
```

- Minimum 2 seconds between any alerts
- Prevents rapid-fire alert spam
- Applies after each alert completes

### 5. **Clean Stop Mechanism**

```typescript
stopAlert(applyCooldown: boolean = true)
```

- Stops voice synthesis immediately
- Stops audio oscillators cleanly
- Clears current alert state
- Optional cooldown application

---

## 📡 API Reference

### Main Methods

#### `triggerAlert(type, mode, message, volume)`
Request to play an alert.

```typescript
alertManager.triggerAlert(
  'distraction',      // type: 'drowsiness' | 'distraction'
  'voice',            // mode: 'voice' | 'sound' | 'vibration' | 'all'
  'Please look forward',  // message: string
  0.8                 // volume: 0.0 to 1.0
)
```

**Returns:** `boolean` - true if alert will play, false if blocked/queued

**Behavior:**
- Checks cooldown period
- Compares priority with current alert
- Interrupts if higher priority
- Queues if lower priority
- Plays immediately if no active alert

#### `stopAlert(applyCooldown?)`
Stop the currently playing alert.

```typescript
alertManager.stopAlert()        // With cooldown
alertManager.stopAlert(false)   // Without cooldown
```

#### `stopAll()`
Stop current alert and clear queue.

```typescript
alertManager.stopAll()
```

#### `clearQueue()`
Clear all queued alerts without stopping current.

```typescript
alertManager.clearQueue()
```

### Status Methods

#### `isActive()`
Check if an alert is currently playing.

```typescript
const active = alertManager.isActive()  // Returns boolean
```

#### `getCurrentAlert()`
Get info about current alert.

```typescript
const alert = alertManager.getCurrentAlert()
// Returns: { type: 'drowsiness' | 'distraction', mode: 'voice' | 'sound' | ... } | null
```

#### `getQueueStatus()`
Get queue status.

```typescript
const status = alertManager.getQueueStatus()
// Returns: { size: number, alerts: Array<{type, priority}> }
```

### Configuration

#### `updateSettings(settings)`
Update AlertManager settings.

```typescript
alertManager.updateSettings({
  cooldownPeriod: 3000,    // 3 seconds
  allowQueue: true,
  maxQueueSize: 3
})
```

---

## 🔄 Alert Flow Diagrams

### Scenario 1: No Active Alert

```
Distraction Detection triggers
         │
         ▼
   AlertManager.triggerAlert('distraction', ...)
         │
         ▼
   Check: isAlertActive? → NO
         │
         ▼
   Play alert immediately
         │
         ▼
   Set isAlertActive = true
         │
         ▼
   Alert plays (voice/sound/vibration)
         │
         ▼
   onAlertComplete() called
         │
         ▼
   isAlertActive = false
   Apply 2s cooldown
```

### Scenario 2: Lower Priority Blocked by Higher Priority

```
Drowsiness alert ACTIVE (priority 10)
         │
         ▼
Distraction alert triggers (priority 5)
         │
         ▼
   AlertManager.triggerAlert('distraction', ...)
         │
         ▼
   Check: isAlertActive? → YES
         │
         ▼
   Check: priority 5 > 10? → NO
         │
         ▼
   Queue alert (if queue not full)
         │
         ▼
   Log: "Alert blocked because another is active"
         │
         ▼
   When drowsiness completes:
   - Wait cooldown (2s)
   - Play queued distraction alert
```

### Scenario 3: Higher Priority Interrupts Lower Priority

```
Distraction alert ACTIVE (priority 5)
         │
         ▼
Drowsiness alert triggers (priority 10)
         │
         ▼
   AlertManager.triggerAlert('drowsiness', ...)
         │
         ▼
   Check: isAlertActive? → YES
         │
         ▼
   Check: priority 10 > 5? → YES
         │
         ▼
   Stop current alert (no cooldown)
         │
         ▼
   Play drowsiness alert immediately
         │
         ▼
   Log: "Higher priority alert interrupting"
```

### Scenario 4: Continuous Drowsiness Alarm (Special Case)

```
Eyes closed for 3+ seconds
         │
         ▼
triggerDrowsinessAlarm()
         │
         ▼
alarmService.startContinuousAlarm()
         │
         ▼
Check: AlertManager.isActive()? → YES
         │
         ▼
AlertManager.stopAll()  // Stop and clear queue
         │
         ▼
Start continuous alarm loop
         │
         ▼
Plays repeatedly until eyes open
         │
         │ (Eyes open)
         ▼
stopDrowsinessAlarm()
         │
         ▼
alarmService.stopContinuousAlarm()
         │
         ▼
Normal alerts can resume
```

---

## 🧪 Testing Scenarios

### Test 1: Basic Alert Play
```typescript
// No active alerts
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)
// Expected: Plays immediately, logs "Playing distraction alert"
```

### Test 2: Priority Interruption
```typescript
// Start low priority
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)

// Immediately trigger high priority
alertManager.triggerAlert('drowsiness', 'voice', 'Wake up', 0.9)
// Expected: Distraction stops, drowsiness plays, log "Higher priority alert interrupting"
```

### Test 3: Queue Processing
```typescript
// Start high priority
alertManager.triggerAlert('drowsiness', 'sound', 'Wake up', 0.9)

// Try to trigger low priority
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)
// Expected: Queued, plays after drowsiness finishes + 2s cooldown
```

### Test 4: Cooldown Period
```typescript
// Play alert
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)

// Wait for completion (voice ~2s)
// Immediately try to trigger again
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)
// Expected: Blocked, log "In cooldown period (Xs remaining)"
```

### Test 5: Stop Active Alert
```typescript
// Start alert
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)

// Stop immediately
alertManager.stopAlert()
// Expected: Voice stops mid-sentence, log "Stopping alert: distraction"
```

### Test 6: Drowsiness Takes Over
```typescript
// Driver looking away (distraction alert active)
alertManager.triggerAlert('distraction', 'voice', 'Look forward', 0.8)

// Driver's eyes close (drowsiness)
alarmService.startContinuousAlarm()
// Expected: Distraction alert stops, drowsiness alarm starts looping
```

---

## 📊 Console Log Examples

### Normal Flow
```
🔔 [AlertManager] Alert request: distraction (priority: 5)
✅ [AlertManager] No active alert, playing distraction alert immediately
▶️ [AlertManager] Playing distraction alert (mode: voice)
📊 [AlertManager] Active alert: distraction, Queue size: 0
✅ [AlertManager] Voice alert finished
🏁 [AlertManager] Alert completed
📊 [AlertManager] Alert finished: distraction, Queue size: 0
```

### Priority Interrupt
```
🔔 [AlertManager] Alert request: distraction (priority: 5)
✅ [AlertManager] No active alert, playing distraction alert immediately
▶️ [AlertManager] Playing distraction alert (mode: voice)
🔔 [AlertManager] Alert request: drowsiness (priority: 10)
⚠️ [AlertManager] Alert blocked: distraction is currently active
🔄 [AlertManager] Higher priority alert (drowsiness) interrupting current alert (distraction)
🛑 [AlertManager] Stopping alert: distraction
✅ [AlertManager] Alert stopped successfully
▶️ [AlertManager] Playing drowsiness alert (mode: voice)
```

### Queue Processing
```
🔔 [AlertManager] Alert request: drowsiness (priority: 10)
✅ [AlertManager] No active alert, playing drowsiness alert immediately
🔔 [AlertManager] Alert request: distraction (priority: 5)
⚠️ [AlertManager] Alert blocked: drowsiness is currently active
📥 [AlertManager] Queueing distraction alert (queue size: 1)
🏁 [AlertManager] Alert completed
📊 [AlertManager] Alert finished: drowsiness, Queue size: 1
▶️ [AlertManager] Playing queued alert: distraction
```

### Cooldown
```
✅ [AlertManager] Voice alert finished
🏁 [AlertManager] Alert completed
🔔 [AlertManager] Alert request: distraction (priority: 5)
⏳ [AlertManager] In cooldown period (1.8s remaining)
```

---

## 🔧 Integration Guide

### Drowsiness Detection Integration

```typescript
// In drowsinessDetection.ts
import alertManager from './alertManager';

// When triggering distraction alert
private triggerAlert(): void {
  const success = alertManager.triggerAlert(
    'distraction',
    this.distractionAlertType,
    'Please look forward',
    this.distractionAlertVolume
  );
  
  if (success) {
    this.alertActive = true;
    this.lastDistractionReminderTime = Date.now();
  }
}

// When driver looks forward again
private stopAlert(): void {
  const currentAlert = alertManager.getCurrentAlert();
  if (currentAlert && currentAlert.type === 'distraction') {
    alertManager.stopAlert();
  }
  this.alertActive = false;
}
```

### Alarm Service Integration

```typescript
// In alarmService.ts
import alertManager from './alertManager';

async startContinuousAlarm(): Promise<void> {
  // Stop any active alerts (drowsiness has highest priority)
  if (alertManager.isActive()) {
    console.log('⚠️ Stopping active alert to play drowsiness alarm (higher priority)');
    alertManager.stopAll();
  }
  
  this.isContinuousAlarm = true;
  await this.playAlarmOnce();
  this.scheduleNextAlarm();
}
```

---

## 🎯 Benefits

1. **No Audio Conflicts**: Only one alert plays at a time
2. **Smart Priority**: Critical alerts always take precedence
3. **User-Friendly**: No jarring interruptions or overlapping sounds
4. **Robust**: Handles edge cases (rapid triggers, user corrections)
5. **Debuggable**: Comprehensive logging for troubleshooting
6. **Maintainable**: Single source of truth for all alerts
7. **Extensible**: Easy to add new alert types or priorities

---

## 📝 Configuration Options

```typescript
interface AlertSettings {
  cooldownPeriod: number;    // Minimum time between alerts (default: 2000ms)
  allowQueue: boolean;       // Enable alert queuing (default: true)
  maxQueueSize: number;      // Max queued alerts (default: 2)
}

// Example: Adjust settings
alertManager.updateSettings({
  cooldownPeriod: 3000,    // 3 seconds between alerts
  allowQueue: true,
  maxQueueSize: 3          // Allow up to 3 queued alerts
});
```

---

## 🚨 Important Notes

1. **Continuous Alarms**: The drowsiness continuous alarm bypasses AlertManager's queuing system - it stops everything and takes over.

2. **Cooldown After Stop**: When an alert is stopped via `stopAlert()`, cooldown applies by default. Use `stopAlert(false)` to skip cooldown.

3. **Queue Size**: Limited to 2 alerts to prevent long backlogs. Older alerts are played first (FIFO).

4. **Priority Values**: Only drowsiness (10) and distraction (5) are currently defined. Higher numbers always win.

5. **Voice Synthesis**: May have browser-specific behavior. AlertManager handles cancellation properly.

---

**Last Updated**: October 22, 2025
**Status**: ✅ Complete and Production Ready
**Version**: 1.0.0
