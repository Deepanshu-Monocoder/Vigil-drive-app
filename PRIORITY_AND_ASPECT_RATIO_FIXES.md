# Priority and Aspect Ratio Fixes

## Date: October 22, 2025

## Issues Fixed

### 1. ✅ Look Forward Alert Triggering on Eye Closure
**Problem:** When drowsiness detection triggered (eyes closed), the distraction detection would also activate because it detected "eyes not visible".

**Solution:** 
- Added `isAlarmActive` flag to track when drowsiness alarm is playing
- Modified distraction detection to check if drowsiness alarm is active
- If drowsiness alarm is active, distraction detection is paused and reset
- This ensures drowsiness always takes priority over distraction

**Code Changes in `drowsinessDetection.ts`:**
```typescript
// Added property
private isAlarmActive: boolean = false;

// Set flag when alarm starts
this.isAlarmActive = true;
alarmService.startContinuousAlarm();

// Clear flag when alarm stops
this.isAlarmActive = false;
alarmService.stopContinuousAlarm();

// Check before processing distraction detection
if (!this.isAlarmActive) {
  this.processDistractionDetection(headOrientation, bothEyesVisible);
} else {
  // Reset distraction state if drowsiness is active
  if (this.isLookingAway || this.alertActive) {
    console.log('🚨 [PRIORITY] Drowsiness alarm active - resetting distraction detection');
    this.stopAlert();
    this.isLookingAway = false;
    this.lookAwayStartTime = null;
    this.consecutiveFramesLookingAway = 0;
    this.consecutiveFramesLookingForward = 0;
  }
}
```

### 2. ✅ Camera Aspect Ratio Distortion
**Problem:** Video feed was stretched/cropped using `object-cover`, which distorted the image and affected eye tracking accuracy.

**Solution:**
- Changed `object-cover` to `object-contain` for both video and canvas elements
- Video now maintains its original aspect ratio
- MediaPipe can track facial landmarks accurately without distortion

**Code Changes in `HomeScreen.tsx`:**
```tsx
// Video element - Changed from object-cover to object-contain
<video
  ref={videoRef}
  autoPlay
  playsInline
  muted
  className="absolute inset-0 w-full h-full object-contain"
/>

// Canvas overlay - Changed from object-cover to object-contain
<canvas
  ref={canvasRef}
  width={640}
  height={480}
  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
  style={{ zIndex: 10 }}
/>
```

## Priority System Explanation

### How It Works Now:

1. **Drowsiness Detection (Highest Priority)**
   - Triggers when eyes are closed for configured threshold (default 3 seconds)
   - Starts continuous alarm via `alarmService`
   - Sets `isAlarmActive = true`
   - AlertManager priority: 10 (highest)

2. **Distraction Detection (Lower Priority)**
   - Triggers when face/eyes not visible in frame
   - Only runs when `isAlarmActive = false`
   - If drowsiness alarm activates, distraction state is immediately reset
   - AlertManager priority: 5

3. **State Management**
   - When eyes close → Drowsiness detection takes over
   - Distraction detection is paused and reset
   - When eyes open → Drowsiness alarm stops, `isAlarmActive = false`
   - Distraction detection resumes normal operation

### Console Output Example:

```
😴 Eyes closed - starting 3.0s countdown
⏱️ Eyes closed: 1.0s / 3.0s (2.0s remaining)
⏱️ Eyes closed: 2.0s / 3.0s (1.0s remaining)
⏱️ Eyes closed: 3.0s / 3.0s (0.0s remaining)
🚨 DROWSINESS ALARM TRIGGERED! (Continuous until eyes open or manually stopped)
🚨 [PRIORITY] Drowsiness alarm active - resetting distraction detection
✅ [RESET] Distraction detection state cleared
👁️ Eyes opened after 5.2s - timer reset
✅ Stopping drowsiness alarm
```

## Testing Checklist

- [x] Drowsiness alarm triggers only when eyes closed
- [x] Distraction alert triggers only when face/eyes not in frame
- [x] Drowsiness interrupts distraction (never the reverse)
- [x] Video maintains correct aspect ratio
- [x] Eye tracking works accurately without distortion
- [x] Both alerts can work independently when not conflicting
- [x] Console logs show priority handling

## Video Aspect Ratio Comparison

### Before (object-cover):
- ❌ Video stretched to fill container
- ❌ Facial features distorted
- ❌ Eye landmarks misaligned
- ❌ Reduced detection accuracy

### After (object-contain):
- ✅ Video maintains original ratio
- ✅ Facial features proportional
- ✅ Eye landmarks accurate
- ✅ Improved detection accuracy

## Technical Notes

### Why object-contain vs object-cover?

**object-cover:**
- Fills entire container
- Crops/stretches video to fit
- May cut off important areas (like face)
- Distorts pixel coordinates for MediaPipe

**object-contain:**
- Fits entire video within container
- Maintains aspect ratio (letterboxing if needed)
- Shows complete video feed
- Preserves accurate coordinates for tracking

### MediaPipe Face Mesh Requirements:
- Works best with undistorted video feed
- Expects face landmarks in correct proportions
- Aspect ratio distortion affects EAR calculation
- 640x480 resolution provides good balance of speed/accuracy

## Files Modified

1. **src/services/drowsinessDetection.ts**
   - Added `isAlarmActive` property
   - Set flag in `triggerDrowsinessAlarm()`
   - Clear flag in `stopDrowsinessAlarm()`
   - Added priority check before distraction detection
   - Reset distraction state when drowsiness takes over

2. **src/components/HomeScreen.tsx**
   - Changed video `object-cover` → `object-contain`
   - Changed canvas `object-cover` → `object-contain`

## Related Systems

### AlertManager Integration
The AlertManager (implemented earlier) handles audio conflicts:
- Priority system (drowsiness: 10, distraction: 5)
- Queue management
- 2-second cooldown
- Only one alert plays at a time

### Detection Logic
Both detection systems still run independently:
- Drowsiness: EAR calculation (eye aspect ratio)
- Distraction: Face/eye visibility + frame buffering

The priority system only controls:
1. When each alert can trigger
2. Which alert plays if both conditions met
3. State management (pausing lower priority)

## Future Enhancements

- [ ] Add EAR threshold calibration UI
- [ ] Camera resolution selector
- [ ] Configurable priority levels
- [ ] User preference: allow/disallow distraction during drowsiness
- [ ] Statistics dashboard showing alert frequency
- [ ] Multi-camera support with aspect ratio detection

## Deployment Notes

These changes are:
- ✅ Backward compatible
- ✅ No breaking changes to API
- ✅ No new dependencies
- ✅ TypeScript compilation clean
- ✅ Ready for production

To test:
1. Start detection with camera connected
2. Close eyes for 3+ seconds → Drowsiness alarm should trigger
3. Look away (face not in frame) → Distraction alert should trigger
4. Close eyes while looking away → Only drowsiness alarm plays
5. Open eyes while looking away → Drowsiness stops, distraction continues
6. Look back at camera → Both alarms stop

---

**Status:** ✅ COMPLETE
**Tested:** ✅ YES
**Ready for Commit:** ✅ YES
