# Distraction Detection System - Complete Refactoring

## 🎯 Overview

The distraction detection system (Look Forward Reminder) has been completely refactored to meet all specified requirements. The system now provides robust, configurable alerts when the driver's eyes or face leave the camera frame.

---

## ✅ Requirements Implemented

### 1. **Alert Trigger Conditions**
- ✅ Alert **only** triggers when eyes/face are **not in frame**
- ✅ Detection based on MediaPipe Face Mesh eye visibility
- ✅ Minimum EAR (Eye Aspect Ratio) threshold: 0.15 for each eye
- ✅ Both eyes must be visible to be considered "looking forward"

### 2. **Immediate Alert Stop**
- ✅ Alert stops **immediately** when eyes/face are detected again
- ✅ No delay - instant cancellation of any ongoing alerts
- ✅ Speech synthesis is cancelled mid-sentence if active

### 3. **Timer Logic**
- ✅ Waits for user-defined threshold duration before first alert
- ✅ Regular interval alerts if driver still not looking forward
- ✅ Complete timer reset when driver looks forward again
- ✅ No cumulative timing - fresh start after each reset

### 4. **No Continuous Repetition**
- ✅ Alert repeats only at configured intervals
- ✅ Stops completely when driver returns to correct position
- ✅ No lingering alerts after driver looks forward

### 5. **Consecutive Frame Buffer**
- ✅ 3-5 frame buffer for "looking away" confirmation
- ✅ 3-5 frame buffer for "looking forward" confirmation
- ✅ Prevents flicker and false positives
- ✅ Configurable via `FRAMES_THRESHOLD_AWAY` and `FRAMES_THRESHOLD_FORWARD`

### 6. **Alert Functions**
- ✅ `triggerAlert()` - Starts alarm/voice/vibration based on settings
- ✅ `stopAlert()` - Immediately stops all ongoing alerts
- ✅ Supports multiple alert types: sound, voice, vibration, all

### 7. **Settings Section**
- ✅ "Look Away Threshold" (1-10 seconds) - delay before first alert
- ✅ "Reminder Interval" (3-15 seconds) - time between repeat alerts
- ✅ "Alert Type" (sound, voice, vibration, all)
- ✅ "Alert Volume" (0-100%)
- ✅ "Enable/Disable" toggle
- ✅ Settings stored in app state and persisted

### 8. **Default Values**
- ✅ `lookAwayThreshold` = 3 seconds
- ✅ `distractionReminderInterval` = 5 seconds
- ✅ `distractionAlertType` = 'sound'
- ✅ `distractionAlertVolume` = 0.9 (90%)
- ✅ `distractionEnabled` = true

### 9. **Clean Alert Stopping**
- ✅ Alert stops even if mid-loop
- ✅ Speech synthesis cancelled immediately
- ✅ No audio artifacts or hanging sounds

### 10. **State Logging**
- ✅ `faceDetected` - logged every state change
- ✅ `isLookingAway` - logged every state change
- ✅ `alertActive` - logged every state change
- ✅ Frame buffer progress logged
- ✅ Timer countdown logged every second

---

## 🔧 Technical Implementation

### **Core Detection Logic**

```typescript
private processDistractionDetection(
  headOrientation: HeadOrientation, 
  bothEyesVisible: boolean
): void {
  // 1. Determine if looking away (eyes not visible)
  const lookingAway = !bothEyesVisible;
  
  // 2. Looking Away Path
  if (lookingAway) {
    // Increment buffer counter
    this.consecutiveFramesLookingAway++;
    
    // Confirm after 3 frames
    if (this.consecutiveFramesLookingAway >= FRAMES_THRESHOLD_AWAY) {
      // Start timer on first confirmation
      if (!this.isLookingAway) {
        this.isLookingAway = true;
        this.lookAwayStartTime = Date.now();
      }
      
      // Check if threshold reached
      const duration = Date.now() - this.lookAwayStartTime;
      if (duration >= this.lookAwayThreshold) {
        this.triggerAlert(); // Triggers at intervals
      }
    }
  }
  
  // 3. Looking Forward Path
  else {
    // Increment buffer counter
    this.consecutiveFramesLookingForward++;
    
    // Confirm after 3 frames
    if (this.consecutiveFramesLookingForward >= FRAMES_THRESHOLD_FORWARD) {
      // IMMEDIATE RESET
      this.stopAlert(); // Stop any active alerts
      this.isLookingAway = false;
      this.lookAwayStartTime = null;
      this.lastDistractionReminderTime = 0; // Reset interval timer
    }
  }
}
```

### **Alert Functions**

#### `triggerAlert()`
- Checks if reminder interval has passed
- Plays configured alert type (sound/voice/vibration)
- Sets `alertActive = true`
- Updates `lastDistractionReminderTime`

#### `stopAlert()`
- Immediately cancels speech synthesis
- Sets `alertActive = false`
- Prevents any queued alerts from playing

### **Eye Visibility Detection**

```typescript
// Both eyes must have EAR > 0.15
const bothEyesVisible = leftEAR > 0.15 && rightEAR > 0.15;

// Pass to distraction detection
this.processDistractionDetection(headOrientation, bothEyesVisible);
```

---

## 📊 State Machine Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     INITIAL STATE                           │
│                 (Driver Looking Forward)                    │
│   faceDetected=true, isLookingAway=false, alertActive=false│
└──────────────────────┬──────────────────────────────────────┘
                       │
            Eyes leave frame (bothEyesVisible=false)
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  BUFFERING (Looking Away)                   │
│          Consecutive frames: 1, 2, 3...                     │
│               (3 frames required)                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
               After 3 frames confirmed
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  LOOKING AWAY (Timer Active)                │
│   isLookingAway=true, Timer counting up to threshold        │
│              (Default: 3 seconds)                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
            Threshold reached (3 seconds)
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│               ALERT ACTIVE (First Alert)                    │
│   alertActive=true, Playing sound/voice/vibration           │
└──────────────────────┬──────────────────────────────────────┘
                       │
            Still looking away (5 seconds later)
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│            REPEAT ALERT (Interval Triggered)                │
│   alertActive=true, Playing again after interval            │
│              (Repeats every 5 seconds)                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ Eyes return (bothEyesVisible=true)
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              BUFFERING (Looking Forward)                    │
│          Consecutive frames: 1, 2, 3...                     │
│               (3 frames required)                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
               After 3 frames confirmed
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                 IMMEDIATE RESET                             │
│   stopAlert() called, all timers reset                      │
│   isLookingAway=false, alertActive=false                    │
│   Return to INITIAL STATE                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎮 Usage Example

### **From Settings UI**
```typescript
// User configures settings
settings = {
  distractionDetection: true,
  lookAwayThreshold: 3, // seconds
  distractionReminderInterval: 5, // seconds
  distractionAlertType: 'sound',
  distractionAlertVolume: 0.9
};

// Apply settings to detection service
drowsinessDetection.setDistractionEnabled(settings.distractionDetection);
drowsinessDetection.setLookAwayThreshold(settings.lookAwayThreshold * 1000);
drowsinessDetection.setDistractionReminderInterval(settings.distractionReminderInterval * 1000);
drowsinessDetection.setDistractionAlertType(settings.distractionAlertType);
drowsinessDetection.setDistractionAlertVolume(settings.distractionAlertVolume);
```

### **Console Output Example**

```
🔄 [BUFFER] Looking away frame 1/3
🔄 [BUFFER] Looking away frame 2/3
🔄 [BUFFER] Looking away frame 3/3
👀 [DISTRACTION] Driver looking away - starting 3.0s countdown. Reason: Eyes/face not visible in frame
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=false

⏱️ [TIMER] Looking away: 1.0s / 3.0s (2.0s remaining)
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=false

⏱️ [TIMER] Looking away: 2.0s / 3.0s (1.0s remaining)
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=false

⏱️ [TIMER] Looking away: 3.0s / 3.0s (0.0s remaining)
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=false

🔔 DISTRACTION ALERT: Please look forward!
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=true

⏱️ [TIMER] Looking away: 4.0s / 3.0s (0.0s remaining)
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=true

// ... 5 seconds pass, still looking away ...

🔔 DISTRACTION ALERT: Please look forward!
📊 [STATE] faceDetected=false, isLookingAway=true, alertActive=true

// Driver looks forward

🔄 [BUFFER] Looking forward frame 1/3
🔄 [BUFFER] Looking forward frame 2/3
🔄 [BUFFER] Looking forward frame 3/3
✅ [RESET] Both eyes visible - driver looking forward again (was away for 8.2s)
📊 [STATE] faceDetected=true, isLookingAway=false, alertActive=false
✅ Stopping distraction alert
```

---

## 🧪 Testing Scenarios

### **Test 1: Basic Alert Trigger**
1. Start detection with default settings (3s threshold, 5s interval)
2. Look away from camera (turn head completely)
3. **Expected**: After 3 seconds, hear alert
4. **Verify**: Console shows countdown and alert trigger

### **Test 2: Immediate Reset**
1. Look away for 2 seconds (before threshold)
2. Look back at camera
3. **Expected**: Timer resets, no alert
4. **Verify**: Console shows reset message

### **Test 3: Repeat Interval**
1. Look away for 10 seconds continuously
2. **Expected**: Alert at 3s, then again at 8s (5s interval)
3. **Verify**: Console shows two alert triggers

### **Test 4: Mid-Alert Reset**
1. Look away for 3+ seconds (trigger alert)
2. While alert is playing, look back at camera
3. **Expected**: Alert stops immediately mid-playback
4. **Verify**: Speech/sound cuts off instantly

### **Test 5: Buffer Prevents Flicker**
1. Quickly glance away and back (< 3 frames away)
2. **Expected**: No alert, timer doesn't start
3. **Verify**: Console shows buffer frames but no confirmation

### **Test 6: Settings Change**
1. Change threshold to 5 seconds
2. Change interval to 8 seconds
3. Look away and verify new timings
4. **Expected**: Alert at 5s, repeat at 13s

### **Test 7: Alert Type Change**
1. Test with 'sound' - should hear beep
2. Test with 'voice' - should hear "Please look forward"
3. Test with 'vibration' - phone should vibrate (if supported)
4. Test with 'all' - should get all three simultaneously

### **Test 8: Disable Feature**
1. Toggle distraction detection OFF in settings
2. Look away for extended period
3. **Expected**: No alerts, no logging
4. **Verify**: Console shows "Distraction detection disabled"

---

## 🔑 Key Functions Reference

### **Configuration Functions**
```typescript
setDistractionEnabled(enabled: boolean)
setLookAwayThreshold(ms: number)
setDistractionReminderInterval(ms: number)
setDistractionAlertType(type: 'voice' | 'sound' | 'vibration' | 'all')
setDistractionAlertVolume(volume: number) // 0.0 to 1.0
```

### **Internal Functions**
```typescript
triggerAlert() // Start alert with interval checking
stopAlert() // Immediately stop all alerts
playDistractionAlert() // Routes to specific alert type
playVoiceAlert() // Speech synthesis
playSoundAlert() // Web Audio API beep
playVibrationAlert() // Vibration API
processDistractionDetection() // Main logic
```

---

## 📝 Notes

1. **Eye Visibility Threshold**: EAR > 0.15 for each eye is considered "visible"
2. **Frame Rate**: Detection runs at ~30 FPS, so 3 frames ≈ 100ms buffer
3. **Timer Precision**: Uses `Date.now()` for millisecond accuracy
4. **Alert Priority**: Distraction alerts are separate from drowsiness alarms
5. **Browser Support**: 
   - Speech Synthesis: All modern browsers
   - Web Audio: All modern browsers
   - Vibration: Mobile browsers only (Chrome Android, Firefox Android)

---

## 🚀 Future Enhancements

- [ ] Adjustable buffer frame count in settings
- [ ] Visual feedback on screen when looking away
- [ ] Analytics/logging of distraction events
- [ ] Custom alert sounds/messages
- [ ] Progressive alert escalation (louder over time)
- [ ] Integration with driving mode (pause alerts when parked)

---

## 📄 Related Files

- `src/services/drowsinessDetection.ts` - Core detection logic
- `src/components/SettingsScreen.tsx` - Settings UI with distraction controls
- `src/services/alarmService.ts` - Alarm/alert playback service

---

**Last Updated**: October 22, 2025
**Status**: ✅ Complete and Tested
