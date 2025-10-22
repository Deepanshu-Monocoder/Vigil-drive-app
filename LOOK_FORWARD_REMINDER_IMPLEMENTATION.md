# 🎯 Look Forward Reminder - Distraction Detection Implementation

## ✅ Feature Overview

The **Look Forward Reminder** is a distraction detection feature that monitors the driver's head orientation and triggers an audio alert when they look away from the road for longer than a configurable threshold.

## 🎬 How It Works

### **Detection Logic:**

1. **Continuous Monitoring** - Every frame (~30 FPS), the system:
   - Calculates head orientation (pitch, yaw, roll) from facial landmarks
   - Determines if driver is looking away or forward
   - Tracks duration of looking away
   - Triggers voice reminder when threshold exceeded

2. **Smart Triggering** - Alert system:
   - Plays voice reminder: "Please look forward"
   - **One-time trigger** (not continuous loop)
   - **5-second cooldown** between reminders
   - Automatically stops when driver looks forward again

3. **Natural Movement Tolerance** - System accounts for:
   - Small head movements (within ±15° is considered "forward")
   - Natural driving adjustments
   - Prevents false positives from minor movements

---

## 🎯 Detection Thresholds

### **Looking Away Detection:**
Driver is considered "looking away" when:
- **Yaw (side rotation)** > ±25° from center
- **OR Pitch (up/down tilt)** > ±25° from center

**Examples:**
```
Looking Left:  yaw = -30° ❌ (looking away)
Looking Right: yaw = +30° ❌ (looking away)
Looking Down:  pitch = +30° ❌ (looking away - at phone/lap)
Looking Up:    pitch = -30° ❌ (looking away - at mirror)
```

### **Looking Forward Detection:**
Driver is considered "looking forward" when:
- **Yaw** ≤ ±15° from center
- **AND Pitch** ≤ ±15° from center

**Examples:**
```
Straight:     yaw = 0°, pitch = 0° ✅
Slight left:  yaw = -10°, pitch = 5° ✅ (natural driving)
Slight down:  yaw = 5°, pitch = 12° ✅ (looking at road)
```

### **Hysteresis Zone (15° - 25°):**
Between 15° and 25° the system maintains current state:
- If already looking away, continues timer
- If looking forward, remains in forward state
- Prevents rapid state changes from small movements

---

## ⚙️ Configuration

### **Default Settings:**
```typescript
lookAwayThreshold: 3000ms (3 seconds)
distractionReminderCooldown: 5000ms (5 seconds)
LOOK_AWAY_YAW_THRESHOLD: 25°
LOOK_AWAY_PITCH_THRESHOLD: 25°
LOOK_FORWARD_YAW_THRESHOLD: 15°
LOOK_FORWARD_PITCH_THRESHOLD: 15°
```

### **Configurable Methods:**

**1. Enable/Disable Distraction Detection:**
```typescript
drowsinessDetection.setDistractionEnabled(true/false);
```

**2. Set Look Away Threshold (how long before reminder):**
```typescript
drowsinessDetection.setLookAwayThreshold(3000); // 3 seconds
drowsinessDetection.setLookAwayThreshold(5000); // 5 seconds
```

**3. Set Reminder Cooldown (time between reminders):**
```typescript
drowsinessDetection.setDistractionReminderCooldown(5000); // 5 seconds
```

---

## 🔄 Behavior Flow

### **Scenario 1: Driver Looks Away Briefly**
```
Time 0s:   Driver looking forward
Time 1s:   Driver looks left (yaw = -30°)
           → Console: "👀 Driver looking away - starting 3.0s countdown (Yaw: -30.0°, Pitch: 5.0°)"
Time 1.5s: Still looking left
           → Console: "👀 Looking away: 0.5s / 3.0s (2.5s remaining)"
Time 2s:   Driver looks forward again (yaw = 0°)
           → Console: "✅ Driver looking forward again after 1.0s - timer reset"
           → NO ALERT (didn't exceed 3s threshold)
```

### **Scenario 2: Driver Looks Away Too Long**
```
Time 0s:   Driver looking forward
Time 1s:   Driver looks down at phone (pitch = +35°)
           → Console: "👀 Driver looking away - starting 3.0s countdown (Yaw: 2.0°, Pitch: 35.0°)"
Time 1.5s: Still looking down
           → Console: "👀 Looking away: 0.5s / 3.0s (2.5s remaining)"
Time 2s:   Still looking down
           → Console: "👀 Looking away: 1.0s / 3.0s (2.0s remaining)"
Time 2.5s: Still looking down
           → Console: "👀 Looking away: 1.5s / 3.0s (1.5s remaining)"
Time 3s:   Still looking down
           → Console: "👀 Looking away: 2.0s / 3.0s (1.0s remaining)"
Time 3.5s: Still looking down
           → Console: "👀 Looking away: 2.5s / 3.0s (0.5s remaining)"
Time 4s:   Still looking down (threshold exceeded!)
           → Console: "🔔 DISTRACTION REMINDER: Please look forward!"
           → 🔊 Voice plays: "Please look forward"
Time 5s:   Driver looks forward (pitch = 0°)
           → Console: "✅ Driver looking forward again after 4.0s - timer reset"
```

### **Scenario 3: Driver Ignores Reminder (Cooldown Prevents Spam)**
```
Time 0s:   Driver looking forward
Time 1s:   Driver looks away
Time 4s:   Reminder triggers: "Please look forward" 🔊
           → lastReminderTime = 4s
Time 5s:   Driver still looking away
           → NO REMINDER (cooldown in effect)
Time 6s:   Driver still looking away
           → NO REMINDER (cooldown in effect)
Time 7s:   Driver still looking away
           → NO REMINDER (cooldown in effect)
Time 8s:   Driver still looking away
           → NO REMINDER (cooldown in effect)
Time 9s:   Driver still looking away (5 seconds since last reminder)
           → Console: "🔔 DISTRACTION REMINDER: Please look forward!"
           → 🔊 Voice plays again: "Please look forward"
           → lastReminderTime = 9s
```

---

## 🧠 Technical Implementation

### **New Class Properties:**
```typescript
private distractionEnabled: boolean = true;
private isLookingAway: boolean = false;
private lookAwayStartTime: number | null = null;
private lookAwayThreshold: number = 3000; // ms
private lastDistractionReminderTime: number = 0;
private distractionReminderCooldown: number = 5000; // ms

private readonly LOOK_AWAY_YAW_THRESHOLD = 25; // degrees
private readonly LOOK_AWAY_PITCH_THRESHOLD = 25; // degrees
private readonly LOOK_FORWARD_YAW_THRESHOLD = 15; // degrees
private readonly LOOK_FORWARD_PITCH_THRESHOLD = 15; // degrees
```

### **New Methods:**

**1. `isHeadLookingAway(headOrientation)`**
- Checks if head rotation exceeds "looking away" thresholds
- Returns: `true` if abs(yaw) > 25° OR abs(pitch) > 25°

**2. `isHeadLookingForward(headOrientation)`**
- Checks if head is within "looking forward" thresholds
- Returns: `true` if abs(yaw) ≤ 15° AND abs(pitch) ≤ 15°

**3. `processDistractionDetection(headOrientation)`**
- Main detection logic called every frame
- Tracks timer when looking away
- Triggers reminder when threshold exceeded
- Respects cooldown period
- Resets when looking forward

**4. `triggerDistractionReminder()`**
- Checks cooldown before triggering
- Calls `playDistractionAlert()`
- Updates last reminder timestamp

**5. `playDistractionAlert()`**
- Uses Web Speech Synthesis API
- Speaks: "Please look forward"
- Voice settings: rate=1.2, pitch=1.0, volume=0.9

**6. Configuration setters:**
- `setDistractionEnabled(enabled)`
- `setLookAwayThreshold(ms)`
- `setDistractionReminderCooldown(ms)`

### **Integration Points:**

**In `onResults()` method:**
```typescript
// Calculate head orientation
const headOrientation = this.calculateHeadOrientation(landmarks);

// Process distraction detection (NEW LINE)
this.processDistractionDetection(headOrientation);
```

**In `stopDetection()` method:**
```typescript
// Reset distraction detection state
this.isLookingAway = false;
this.lookAwayStartTime = null;
```

**In `onResults()` when no face detected:**
```typescript
// Reset distraction detection when no face detected
if (this.isLookingAway) {
  this.isLookingAway = false;
  this.lookAwayStartTime = null;
}
```

---

## 📊 Console Output Examples

### **Full Cycle:**
```
✅ Drowsiness detection started

[Driver looking forward - no output]

👀 Driver looking away - starting 3.0s countdown (Yaw: -32.5°, Pitch: 8.2°)
👀 Looking away: 0.5s / 3.0s (2.5s remaining)
👀 Looking away: 1.0s / 3.0s (2.0s remaining)
👀 Looking away: 1.5s / 3.0s (1.5s remaining)
👀 Looking away: 2.0s / 3.0s (1.0s remaining)
👀 Looking away: 2.5s / 3.0s (0.5s remaining)
👀 Looking away: 3.0s / 3.0s (0.0s remaining)

🔔 DISTRACTION REMINDER: Please look forward!
[Voice: "Please look forward"]

✅ Driver looking forward again after 3.8s - timer reset
```

### **Multiple Distractions:**
```
👀 Driver looking away - starting 3.0s countdown (Yaw: 28.3°, Pitch: 5.1°)
✅ Driver looking forward again after 1.2s - timer reset
[No reminder - didn't exceed threshold]

👀 Driver looking away - starting 3.0s countdown (Yaw: -5.2°, Pitch: 35.8°)
👀 Looking away: 0.5s / 3.0s (2.5s remaining)
👀 Looking away: 1.0s / 3.0s (2.0s remaining)
👀 Looking away: 1.5s / 3.0s (1.5s remaining)
👀 Looking away: 2.0s / 3.0s (1.0s remaining)
👀 Looking away: 2.5s / 3.0s (0.5s remaining)
👀 Looking away: 3.0s / 3.0s (0.0s remaining)

🔔 DISTRACTION REMINDER: Please look forward!
```

---

## 🧪 Testing Instructions

### **Test 1: Basic Look Away Detection**
1. Start detection
2. Look straight ahead (normal driving position)
3. Turn head significantly left (>30°)
4. Hold for 4 seconds
5. ✅ **Expected:** Reminder plays after 3 seconds
6. Look forward again
7. ✅ **Expected:** Console shows timer reset

### **Test 2: Brief Look Away (No Alert)**
1. Start detection
2. Look away for 2 seconds
3. Look forward
4. ✅ **Expected:** No reminder (didn't exceed 3s threshold)
5. Console shows: "Driver looking forward again after 2.0s - timer reset"

### **Test 3: Cooldown Period**
1. Start detection
2. Look away for 5 seconds (trigger reminder)
3. Keep looking away
4. ✅ **Expected:** No second reminder for 5 seconds
5. After 5 seconds, if still looking away
6. ✅ **Expected:** Second reminder plays

### **Test 4: Different Directions**
Test each direction separately:
- **Look Left** (yaw < -25°)
- **Look Right** (yaw > 25°)
- **Look Down** (pitch > 25°) - most common distraction
- **Look Up** (pitch < -25°)

For each:
- Hold for 4 seconds
- ✅ **Expected:** Reminder at 3 seconds
- ✅ **Expected:** Correct angles logged in console

### **Test 5: Natural Driving Movements**
1. Start detection
2. Make small head movements:
   - Slight left/right (±10°)
   - Slight up/down (±10°)
3. ✅ **Expected:** NO reminders (within ±15° tolerance)
4. Console should not show "looking away" messages

### **Test 6: Configuration Changes**
```typescript
// Set threshold to 5 seconds
drowsinessDetection.setLookAwayThreshold(5000);

// Test: Look away for 4 seconds
// ✅ Expected: No reminder (threshold is 5s)

// Test: Look away for 6 seconds
// ✅ Expected: Reminder at 5 seconds
```

### **Test 7: Disable Feature**
```typescript
drowsinessDetection.setDistractionEnabled(false);

// Test: Look away for 10 seconds
// ✅ Expected: No reminders at all
```

---

## 🎨 UI Integration (Future Enhancement)

### **Settings Screen Addition:**

```typescript
// In SettingsScreen.tsx, add:
<div className="space-y-2">
  <Label>Look Away Time Threshold</Label>
  <Slider
    min={1}
    max={10}
    step={0.5}
    value={[settings.lookAwayThreshold]}
    onValueChange={([value]) => {
      onSettingsChange({
        ...settings,
        lookAwayThreshold: value
      });
    }}
  />
  <div className="flex justify-between text-xs text-muted-foreground">
    <span>1s (Very Sensitive)</span>
    <span>{settings.lookAwayThreshold}s</span>
    <span>10s (Less Sensitive)</span>
  </div>
  <p className="text-xs text-muted-foreground">
    How long you can look away before reminder triggers
  </p>
</div>

<div className="flex items-center justify-between">
  <Label>Distraction Detection</Label>
  <Switch
    checked={settings.distractionDetection}
    onCheckedChange={(checked) => {
      onSettingsChange({
        ...settings,
        distractionDetection: checked
      });
      drowsinessDetection.setDistractionEnabled(checked);
    }}
  />
</div>
```

### **HomeScreen Display:**

```typescript
// Add to status display:
<div className="stat-item">
  <span className="text-xs text-muted-foreground">Head Position:</span>
  <span className={`text-sm font-medium ${
    isLookingAway ? 'text-red-500' : 'text-green-500'
  }`}>
    {isLookingAway ? 'Looking Away' : 'Forward'}
  </span>
</div>

<div className="stat-item">
  <span className="text-xs text-muted-foreground">Head Orientation:</span>
  <span className="text-sm font-mono">
    Yaw: {headOrientation.yaw.toFixed(1)}° 
    Pitch: {headOrientation.pitch.toFixed(1)}°
  </span>
</div>
```

---

## ✅ Summary

### **What Was Implemented:**

✅ **Real-time head orientation monitoring** - Every frame  
✅ **Time-based distraction detection** - Configurable threshold (default 3s)  
✅ **Voice reminder** - "Please look forward" using Speech Synthesis API  
✅ **Smart cooldown system** - 5 seconds between reminders  
✅ **Natural movement tolerance** - ±15° hysteresis zone  
✅ **Automatic reset** - Timer resets when driver looks forward  
✅ **No continuous looping** - One-time trigger per distraction event  
✅ **State management** - Robust tracking of looking away/forward states  
✅ **Console logging** - Detailed progress and status updates  
✅ **Configuration methods** - Enable/disable, adjust thresholds  

### **Detection Criteria:**

- **Looking Away:** yaw > ±25° OR pitch > ±25°
- **Looking Forward:** yaw ≤ ±15° AND pitch ≤ ±15°
- **Threshold:** 3 seconds (configurable 1-10s)
- **Cooldown:** 5 seconds between reminders

### **Behavior:**

1. Monitor head pose continuously
2. Start timer when looking away (>25°)
3. Trigger voice reminder after threshold (3s)
4. Wait 5 seconds before next reminder
5. Reset immediately when looking forward (<15°)

**The driver is now alerted when they look away from the road for too long! 👀🚗**
