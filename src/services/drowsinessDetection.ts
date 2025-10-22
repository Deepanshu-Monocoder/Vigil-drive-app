/**
 * Drowsiness Detection Service
 * Uses MediaPipe Face Mesh for real-time eye and head tracking
 */

import { FaceMesh, Results } from '@mediapipe/face_mesh';
import alarmService from './alarmService';
import alertManager from './alertManager';

export type EyeStatus = 'Open' | 'Closed' | 'Not detected';
export type HeadOrientation = {
  pitch: number; // Up/Down tilt
  yaw: number;   // Left/Right rotation
  roll: number;  // Head tilt
};

export interface DetectionResult {
  eyeStatus: EyeStatus;
  leftEyeOpen: boolean;
  rightEyeOpen: boolean;
  headOrientation: HeadOrientation;
  faceDetected: boolean;
  confidence: number;
  timestamp: number;
}

export type DetectionCallback = (result: DetectionResult) => void;

// Eye landmark indices for MediaPipe Face Mesh (468-point model)
// Six key landmarks around each eye for EAR calculation
// Left eye: [p1, p2, p3, p4, p5, p6]
const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144];

// Right eye: [p1, p2, p3, p4, p5, p6]
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380];

// Eye Aspect Ratio (EAR) threshold for detecting closed eyes
// Default: 0.2 (lower values = more sensitive to eye closure)
const DEFAULT_EAR_THRESHOLD = 0.2;

class DrowsinessDetectionService {
  private faceMesh: FaceMesh | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private isRunning: boolean = false;
  private callbacks: DetectionCallback[] = [];
  private lastResult: DetectionResult | null = null;
  private animationFrameId: number | null = null;
  private lastAlarmTime: number = 0;
  private alarmCooldown: number = 10000; // 10 seconds cooldown between alarms
  private alarmEnabled: boolean = true;
  private isAlarmActive: boolean = false; // Track if drowsiness alarm is currently active
  private eyeClosureStartTime: number | null = null; // Track when eyes first closed
  private eyeClosureThreshold: number = 3000; // Time in milliseconds before alarm (default 3 seconds)
  private earThreshold: number = DEFAULT_EAR_THRESHOLD; // Configurable EAR threshold

  // Distraction Detection (Look Forward Reminder) Properties
  private distractionEnabled: boolean = true; // Enable/disable distraction detection
  private isLookingAway: boolean = false; // Track if driver is looking away
  private lookAwayStartTime: number | null = null; // When driver started looking away
  private lookAwayThreshold: number = 5000; // Time threshold before triggering reminder (default 5 seconds)
  private lastDistractionReminderTime: number = 0; // Last time distraction reminder was triggered
  private distractionReminderInterval: number = 6000; // Reminder repeat interval (default 6 seconds)
  private consecutiveFramesLookingAway: number = 0; // Track consecutive frames looking away
  private consecutiveFramesLookingForward: number = 0; // Track consecutive frames looking forward
  private readonly FRAMES_THRESHOLD_AWAY = 3; // Frames needed to confirm looking away
  private readonly FRAMES_THRESHOLD_FORWARD = 3; // Frames needed to confirm looking forward (buffer)
  private alertActive: boolean = false; // Track if alert is currently active/playing
  
  // Thresholds for head orientation (in degrees)
  private LOOK_AWAY_YAW_THRESHOLD = 30; // Side rotation threshold (increased for better tolerance)
  private LOOK_AWAY_PITCH_THRESHOLD = 30; // Up/down tilt threshold (increased for better tolerance)
  private LOOK_FORWARD_YAW_THRESHOLD = 15; // Return to forward threshold (yaw)
  private LOOK_FORWARD_PITCH_THRESHOLD = 15; // Return to forward threshold (pitch)
  
  // Alert settings
  private distractionAlertType: 'voice' | 'sound' | 'vibration' | 'all' = 'voice'; // Default to voice
  private distractionAlertVolume: number = 0.8; // 0.0 to 1.0

  constructor() {
    this.onResults = this.onResults.bind(this);
  }

  /**
   * Initialize the detection system
   */
  async initialize(videoElement: HTMLVideoElement, canvasElement?: HTMLCanvasElement): Promise<void> {
    try {
      console.log('🎬 Initializing Drowsiness Detection...');
      
      this.videoElement = videoElement;
      this.canvasElement = canvasElement || null;

      // Initialize MediaPipe Face Mesh
      this.faceMesh = new FaceMesh({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        }
      });

      this.faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      this.faceMesh.onResults(this.onResults);

      console.log('✅ MediaPipe Face Mesh initialized');
    } catch (error) {
      console.error('❌ Failed to initialize detection:', error);
      throw error;
    }
  }

  /**
   * Start detection with existing video stream
   */
  async startDetection(): Promise<void> {
    if (!this.videoElement || !this.faceMesh) {
      throw new Error('Detection not initialized. Call initialize() first.');
    }

    if (this.isRunning) {
      console.warn('⚠️ Detection already running');
      return;
    }

    try {
      console.log('🚀 Starting detection...');

      // Check if video has a stream
      if (!this.videoElement.srcObject) {
        throw new Error('Video element has no stream. Connect camera first.');
      }

      this.isRunning = true;
      
      // Start processing frames
      this.processFrame();
      
      console.log('✅ Detection started successfully');
    } catch (error) {
      console.error('❌ Failed to start detection:', error);
      throw error;
    }
  }

  /**
   * Process video frames for detection
   */
  private async processFrame(): Promise<void> {
    if (!this.isRunning || !this.faceMesh || !this.videoElement) {
      return;
    }

    try {
      // Send frame to MediaPipe for processing
      if (this.videoElement.readyState === this.videoElement.HAVE_ENOUGH_DATA) {
        await this.faceMesh.send({ image: this.videoElement });
      }
    } catch (error) {
      console.error('Error processing frame:', error);
    }

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  /**
   * Stop detection
   */
  stopDetection(): void {
    console.log('🛑 Stopping detection...');
    
    this.isRunning = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.eyeClosureStartTime = null;
    this.lastResult = null;

    // Stop any active alarm
    this.stopDrowsinessAlarm();

    // Reset distraction detection state
    this.isLookingAway = false;
    this.lookAwayStartTime = null;
    
    // Clear canvas if present
    if (this.canvasElement) {
      const ctx = this.canvasElement.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
      }
    }
    
    console.log('✅ Detection stopped');
  }

  /**
   * Set the EAR threshold for eye closure detection
   * @param threshold - Value between 0.1 and 0.4 (lower = more sensitive)
   */
  setEARThreshold(threshold: number): void {
    // Clamp threshold to reasonable range
    this.earThreshold = Math.max(0.1, Math.min(0.4, threshold));
    console.log(`👁️ EAR threshold set to: ${this.earThreshold.toFixed(3)}`);
  }

  /**
   * Get the current EAR threshold
   */
  getEARThreshold(): number {
    return this.earThreshold;
  }

  /**
   * Add callback for detection results
   */
  onDetection(callback: DetectionCallback): () => void {
    this.callbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.callbacks = this.callbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Configure alarm settings
   */
  setAlarmEnabled(enabled: boolean) {
    this.alarmEnabled = enabled;
  }

  /**
   * Set alarm cooldown period (milliseconds)
   */
  setAlarmCooldown(ms: number) {
    this.alarmCooldown = ms;
  }

  /**
   * Set eye closure threshold (milliseconds)
   * How long eyes must be closed before triggering alarm
   */
  setEyeClosureThreshold(ms: number) {
    this.eyeClosureThreshold = ms;
    console.log(`⏱️ Eye closure threshold set to ${ms}ms (${ms / 1000}s)`);
  }

  /**
   * Enable/disable distraction detection
   */
  setDistractionEnabled(enabled: boolean) {
    this.distractionEnabled = enabled;
    console.log(`👀 Distraction detection ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Set look away threshold (milliseconds)
   * How long driver must look away before triggering reminder
   */
  setLookAwayThreshold(ms: number) {
    this.lookAwayThreshold = ms;
    console.log(`⏱️ Look away threshold set to ${ms}ms (${ms / 1000}s)`);
  }

  /**
   * Set distraction reminder interval (milliseconds)
   * Time between repeated reminders if driver still looking away
   */
  setDistractionReminderInterval(ms: number) {
    this.distractionReminderInterval = ms;
    console.log(`⏱️ Distraction reminder interval set to ${ms}ms (${ms / 1000}s)`);
  }

  /**
   * Set alert type for distraction detection
   */
  setDistractionAlertType(type: 'voice' | 'sound' | 'vibration' | 'all') {
    this.distractionAlertType = type;
    console.log(`🔔 Distraction alert type set to: ${type}`);
  }

  /**
   * Set alert volume for distraction detection
   */
  setDistractionAlertVolume(volume: number) {
    this.distractionAlertVolume = Math.max(0, Math.min(1, volume));
    console.log(`🔊 Distraction alert volume set to: ${(this.distractionAlertVolume * 100).toFixed(0)}%`);
  }

  /**
   * Trigger drowsiness alarm (starts continuous alarm)
   */
  private triggerDrowsinessAlarm(): void {
    if (!this.alarmEnabled) return;

    // Only trigger if not already playing
    if (alarmService.isContinuousAlarmPlaying()) {
      return;
    }

    const now = Date.now();
    const timeSinceLastAlarm = now - this.lastAlarmTime;

    // Check if cooldown period has passed
    if (timeSinceLastAlarm < this.alarmCooldown) {
      console.log(`⏳ Alarm cooldown: ${Math.round((this.alarmCooldown - timeSinceLastAlarm) / 1000)}s remaining`);
      return;
    }

    // Start continuous alarm
    console.log('🚨 DROWSINESS ALARM TRIGGERED! (Continuous until eyes open or manually stopped)');
    this.isAlarmActive = true; // Mark alarm as active
    alarmService.startContinuousAlarm().catch(err => {
      console.error('Failed to start continuous alarm:', err);
    });

    this.lastAlarmTime = now;
  }

  /**
   * Stop drowsiness alarm
   */
  stopDrowsinessAlarm(): void {
    if (alarmService.isContinuousAlarmPlaying()) {
      console.log('✅ Stopping drowsiness alarm');
      alarmService.stopContinuousAlarm();
      this.isAlarmActive = false; // Mark alarm as inactive
    }
  }

  /**
   * Trigger distraction alert (Look Forward alert)
   * Uses AlertManager to prevent interference with other alerts
   */
  private triggerAlert(): void {
    if (!this.distractionEnabled) return;

    const now = Date.now();
    const timeSinceLastReminder = now - this.lastDistractionReminderTime;

    // Check if reminder interval has passed
    if (timeSinceLastReminder < this.distractionReminderInterval) {
      // Still in interval period, don't trigger
      return;
    }

    // Request alert from AlertManager
    console.log('🔔 DISTRACTION ALERT: Requesting alert from AlertManager');
    
    const message = 'Please look forward';
    const success = alertManager.triggerAlert(
      'distraction',
      this.distractionAlertType,
      message,
      this.distractionAlertVolume
    );

    if (success) {
      this.alertActive = true;
      this.lastDistractionReminderTime = now;
    } else {
      console.log('⚠️ Distraction alert not played (blocked by AlertManager)');
    }
  }

  /**
   * Stop distraction alert immediately
   * Notifies AlertManager to stop any active alerts
   */
  private stopAlert(): void {
    if (!this.alertActive) return;

    console.log('✅ Stopping distraction alert via AlertManager');
    
    // Stop alert through AlertManager
    const currentAlert = alertManager.getCurrentAlert();
    if (currentAlert && currentAlert.type === 'distraction') {
      alertManager.stopAlert();
    }

    this.alertActive = false;
  }



  /**
   * Check if driver is looking away based on head orientation
   */
  private isHeadLookingAway(headOrientation: HeadOrientation): boolean {
    const { yaw, pitch } = headOrientation;
    
    // Looking away if yaw (side rotation) or pitch (up/down) exceeds threshold
    return Math.abs(yaw) > this.LOOK_AWAY_YAW_THRESHOLD || 
           Math.abs(pitch) > this.LOOK_AWAY_PITCH_THRESHOLD;
  }

  /**
   * Check if driver is looking forward based on head orientation
   */
  private isHeadLookingForward(headOrientation: HeadOrientation): boolean {
    const { yaw, pitch } = headOrientation;
    
    // Looking forward if both yaw and pitch are within forward threshold
    return Math.abs(yaw) <= this.LOOK_FORWARD_YAW_THRESHOLD && 
           Math.abs(pitch) <= this.LOOK_FORWARD_PITCH_THRESHOLD;
  }

  /**
   * Process distraction detection logic - Enhanced with eye visibility
   * Detects if driver is looking away based on:
   * 1. Both eyes not visible (looking back/away/down)
   * 2. Head orientation exceeds thresholds
   * 
   * Requirements:
   * - Alert only triggers when eyes/face not in frame
   * - Waits for threshold duration before first alert
   * - Repeats at regular intervals if still looking away
   * - Immediately stops alert when driver looks forward
   * - Uses consecutive frame buffer to prevent flicker
   */
  private processDistractionDetection(headOrientation: HeadOrientation, bothEyesVisible: boolean): void {
    if (!this.distractionEnabled) return;

    const currentTime = Date.now();
    
    // Log current state for debugging
    const faceDetected = bothEyesVisible;
    
    // Determine if driver is looking away
    // Looking away ONLY if: both eyes not visible (face not in frame or eyes hidden)
    const lookingAway = !bothEyesVisible;
    
    if (lookingAway) {
      // Driver is looking away - increment consecutive frames counter
      this.consecutiveFramesLookingAway++;
      this.consecutiveFramesLookingForward = 0;
      
      // Require multiple consecutive frames to confirm looking away (reduce false positives)
      if (this.consecutiveFramesLookingAway >= this.FRAMES_THRESHOLD_AWAY) {
        
        // Start timer if just started looking away
        if (!this.isLookingAway) {
          this.isLookingAway = true;
          this.lookAwayStartTime = currentTime;
          
          const reason = !bothEyesVisible ? 'Eyes/face not visible in frame' : 'Face detected but eyes hidden';
          console.log(`👀 [DISTRACTION] Driver looking away - starting ${(this.lookAwayThreshold / 1000).toFixed(1)}s countdown. Reason: ${reason}`);
          console.log(`📊 [STATE] faceDetected=${faceDetected}, isLookingAway=${this.isLookingAway}, alertActive=${this.alertActive}`);
        } else if (this.lookAwayStartTime !== null) {
          // Calculate how long driver has been looking away
          const lookAwayDuration = currentTime - this.lookAwayStartTime;
          const remainingTime = Math.max(0, this.lookAwayThreshold - lookAwayDuration);
          
          // Log progress every 1 second
          if (Math.floor(lookAwayDuration / 1000) > Math.floor((lookAwayDuration - 16) / 1000)) {
            console.log(`⏱️ [TIMER] Looking away: ${(lookAwayDuration / 1000).toFixed(1)}s / ${(this.lookAwayThreshold / 1000).toFixed(1)}s (${(remainingTime / 1000).toFixed(1)}s remaining)`);
            console.log(`📊 [STATE] faceDetected=${faceDetected}, isLookingAway=${this.isLookingAway}, alertActive=${this.alertActive}`);
          }
          
          // Check if driver has been looking away long enough to trigger alert
          if (lookAwayDuration >= this.lookAwayThreshold) {
            this.triggerAlert();
          }
        }
      } else {
        // Not enough consecutive frames yet
        console.log(`🔄 [BUFFER] Looking away frame ${this.consecutiveFramesLookingAway}/${this.FRAMES_THRESHOLD_AWAY}`);
      }
    } else {
      // Driver appears to be looking forward (both eyes visible)
      this.consecutiveFramesLookingForward++;
      this.consecutiveFramesLookingAway = 0;
      
      // Use buffer to confirm looking forward (3-5 consecutive frames)
      if (this.consecutiveFramesLookingForward >= this.FRAMES_THRESHOLD_FORWARD) {
        
        // Driver confirmed looking forward - IMMEDIATELY reset everything
        if (this.isLookingAway || this.alertActive) {
          const wasAwayFor = this.lookAwayStartTime ? ((currentTime - this.lookAwayStartTime) / 1000).toFixed(1) : '0';
          console.log(`✅ [RESET] Both eyes visible - driver looking forward again (was away for ${wasAwayFor}s)`);
          console.log(`📊 [STATE] faceDetected=${faceDetected}, isLookingAway=${false}, alertActive=${false}`);
          
          // Stop any active alert immediately
          this.stopAlert();
          
          // Reset all timers and states
          this.isLookingAway = false;
          this.lookAwayStartTime = null;
          this.lastDistractionReminderTime = 0; // Reset reminder timer completely
          this.consecutiveFramesLookingAway = 0;
          this.consecutiveFramesLookingForward = 0;
        }
      } else {
        // Not enough consecutive frames yet - buffer period
        console.log(`🔄 [BUFFER] Looking forward frame ${this.consecutiveFramesLookingForward}/${this.FRAMES_THRESHOLD_FORWARD}`);
      }
    }
  }

  /**
   * Process face mesh results
   */
  private onResults(results: Results): void {
    if (!this.isRunning) return;

    const timestamp = Date.now();

    // No face detected at all
    if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
      // When no face is detected, we should trigger distraction alert
      // because the driver is not looking at the camera/road
      const headOrientation: HeadOrientation = { pitch: 0, yaw: 0, roll: 0 };
      this.processDistractionDetection(headOrientation, false);

      const result: DetectionResult = {
        eyeStatus: 'Not detected',
        leftEyeOpen: false,
        rightEyeOpen: false,
        headOrientation: { pitch: 0, yaw: 0, roll: 0 },
        faceDetected: false,
        confidence: 0,
        timestamp
      };
      
      this.notifyCallbacks(result);
      this.drawResults(results);
      return;
    }

    // Process face landmarks
    const landmarks = results.multiFaceLandmarks[0];
    
    // Calculate Eye Aspect Ratios for both eyes using the correct formula
    const leftEAR = this.calculateEAR(landmarks, LEFT_EYE_INDICES);
    const rightEAR = this.calculateEAR(landmarks, RIGHT_EYE_INDICES);
    const avgEAR = (leftEAR + rightEAR) / 2.0;

    // Debug logging for EAR values (log every 2 seconds)
    if (Math.floor(timestamp / 2000) > Math.floor((this.lastResult?.timestamp || 0) / 2000)) {
      console.log(`👁️ [EYE DEBUG] Left EAR: ${leftEAR.toFixed(3)}, Right EAR: ${rightEAR.toFixed(3)}, Avg: ${avgEAR.toFixed(3)}, Threshold: ${this.earThreshold}`);
      console.log(`👁️ [EYE DEBUG] Eyes status: ${avgEAR < this.earThreshold ? 'CLOSED' : 'OPEN'}`);
    }

    // Check if EAR is below threshold (eyes closed)
    const eyesClosed = avgEAR < this.earThreshold;
    
    const currentTime = Date.now();
    
    // Track how long eyes have been closed using time-based detection
    if (eyesClosed) {
      // Start timer if eyes just closed
      if (this.eyeClosureStartTime === null) {
        this.eyeClosureStartTime = currentTime;
        console.log(`😴 Eyes closed - starting ${(this.eyeClosureThreshold / 1000).toFixed(1)}s countdown`);
      }
      
      // Calculate how long eyes have been closed
      const eyesClosedDuration = currentTime - this.eyeClosureStartTime;
      const remainingTime = Math.max(0, this.eyeClosureThreshold - eyesClosedDuration);
      
      // Log progress every 0.5 seconds
      if (Math.floor(eyesClosedDuration / 500) > Math.floor((eyesClosedDuration - 16) / 500)) {
        console.log(`⏱️ Eyes closed: ${(eyesClosedDuration / 1000).toFixed(1)}s / ${(this.eyeClosureThreshold / 1000).toFixed(1)}s (${(remainingTime / 1000).toFixed(1)}s remaining)`);
      }
      
      // Check if eyes have been closed long enough to trigger alarm
      if (eyesClosedDuration >= this.eyeClosureThreshold) {
        this.triggerDrowsinessAlarm();
      }
    } else {
      // Eyes opened - reset timer and stop alarm
      if (this.eyeClosureStartTime !== null) {
        const wasClosedFor = (currentTime - this.eyeClosureStartTime) / 1000;
        console.log(`👁️ Eyes opened after ${wasClosedFor.toFixed(1)}s - timer reset`);
        this.eyeClosureStartTime = null;
        
        // Stop continuous alarm when eyes open
        this.stopDrowsinessAlarm();
      }
    }

    // Determine eye status for display
    let eyeStatus: EyeStatus;
    if (eyesClosed) {
      eyeStatus = 'Closed';
    } else {
      eyeStatus = 'Open';
    }
    
    // Determine individual eye status for detailed tracking
    const leftEyeOpen = leftEAR >= this.earThreshold;
    const rightEyeOpen = rightEAR >= this.earThreshold;

    // Calculate head orientation
    const headOrientation = this.calculateHeadOrientation(landmarks);

    // Process distraction detection (Look Forward Reminder)
    // Only consider eyes visible if both eyes are detected (valid EAR values)
    // Eyes are considered visible if EAR is above a minimal threshold (not looking away/down)
    const bothEyesVisible = leftEAR > 0.15 && rightEAR > 0.15; // Minimum EAR for eye visibility
    
    // DON'T trigger distraction detection if drowsiness alarm is active (eyes closed)
    // Drowsiness takes priority over distraction
    if (!this.isAlarmActive) {
      this.processDistractionDetection(headOrientation, bothEyesVisible);
    } else {
      // If drowsiness alarm is active, reset distraction detection state
      if (this.isLookingAway || this.alertActive) {
        console.log('🚨 [PRIORITY] Drowsiness alarm active - resetting distraction detection');
        this.stopAlert();
        this.isLookingAway = false;
        this.lookAwayStartTime = null;
        this.consecutiveFramesLookingAway = 0;
        this.consecutiveFramesLookingForward = 0;
      }
    }

    // Create result
    const result: DetectionResult = {
      eyeStatus,
      leftEyeOpen,
      rightEyeOpen,
      headOrientation,
      faceDetected: true,
      confidence: avgEAR,
      timestamp
    };

    this.lastResult = result;
    this.notifyCallbacks(result);
    this.drawResults(results);
  }

  /**
   * Calculate Eye Aspect Ratio (EAR)
   * Formula: EAR = (‖p2 - p6‖ + ‖p3 - p5‖) / (2 * ‖p1 - p4‖)
   * where p1..p6 are the 6 key eye landmarks
   * Based on the specification: eyeIndices = [p1, p2, p3, p4, p5, p6]
   */
  private calculateEAR(landmarks: any[], eyeIndices: number[]): number {
    try {
      // Validate landmarks exist
      if (!landmarks || landmarks.length === 0) {
        console.warn('⚠️ No landmarks provided for EAR calculation');
        return 0;
      }

      // Helper function to get landmark point
      const p = (i: number) => {
        const idx = eyeIndices[i];
        if (idx >= landmarks.length) {
          console.warn(`⚠️ Invalid landmark index: ${idx}`);
          return { x: 0, y: 0, z: 0 };
        }
        return landmarks[idx];
      };
      
      // Calculate distance between two points (2D distance for better accuracy)
      const dist = (a: number, b: number) => {
        const pa = p(a);
        const pb = p(b);
        
        // Validate points
        if (!pa || !pb || pa.x === undefined || pb.x === undefined) {
          console.warn('⚠️ Invalid landmark points for distance calculation');
          return 0;
        }
        
        // Use 2D distance (x, y only) for more stable EAR calculation
        const dx = pa.x - pb.x;
        const dy = pa.y - pb.y;
        return Math.sqrt(dx * dx + dy * dy);
      };
      
      // EAR formula: (dist(p2,p6) + dist(p3,p5)) / (2.0 * dist(p1,p4))
      // Indices: p1=0, p2=1, p3=2, p4=3, p5=4, p6=5
      const vertical1 = dist(1, 5); // Top to bottom (outer)
      const vertical2 = dist(2, 4); // Top to bottom (inner)
      const horizontal = dist(0, 3); // Left to right (corner to corner)
      
      const numerator = vertical1 + vertical2;
      const denominator = 2.0 * horizontal;
      
      // Avoid division by zero
      if (denominator === 0 || denominator < 0.001) {
        console.warn('⚠️ Invalid denominator in EAR calculation');
        return 0;
      }
      
      const ear = numerator / denominator;
      
      // Sanity check - EAR should be between 0 and 1
      if (ear < 0 || ear > 1.0) {
        console.warn(`⚠️ EAR value out of range: ${ear.toFixed(3)}`);
        return Math.max(0, Math.min(1.0, ear));
      }
      
      return ear;
    } catch (error) {
      console.error('❌ Error calculating EAR:', error);
      return 0;
    }
  }

  /**
   * Calculate Euclidean distance between two points
   */
  private euclideanDistance(point1: any, point2: any): number {
    const dx = point2.x - point1.x;
    const dy = point2.y - point1.y;
    const dz = (point2.z || 0) - (point1.z || 0);
    
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Calculate head orientation (pitch, yaw, roll)
   */
  private calculateHeadOrientation(landmarks: any[]): HeadOrientation {
    // Use key facial landmarks for orientation
    const noseTip = landmarks[1];
    const chin = landmarks[152];
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const foreheadCenter = landmarks[10];

    // Calculate pitch (up/down tilt)
    const pitch = Math.atan2(
      chin.y - noseTip.y,
      chin.z - noseTip.z
    ) * (180 / Math.PI);

    // Calculate yaw (left/right rotation)
    const yaw = Math.atan2(
      noseTip.x - ((leftEye.x + rightEye.x) / 2),
      noseTip.z - ((leftEye.z + rightEye.z) / 2)
    ) * (180 / Math.PI);

    // Calculate roll (head tilt)
    const roll = Math.atan2(
      rightEye.y - leftEye.y,
      rightEye.x - leftEye.x
    ) * (180 / Math.PI);

    return {
      pitch: Math.round(pitch),
      yaw: Math.round(yaw),
      roll: Math.round(roll)
    };
  }

  /**
   * Draw detection results on canvas
   */
  private drawResults(results: Results): void {
    if (!this.canvasElement) return;

    const canvasCtx = this.canvasElement.getContext('2d');
    if (!canvasCtx) return;

    // Clear canvas
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);

    // Draw video frame
    if (this.videoElement) {
      canvasCtx.drawImage(
        this.videoElement,
        0, 0,
        this.canvasElement.width,
        this.canvasElement.height
      );
    }

    // Draw face mesh if detected
    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const landmarks = results.multiFaceLandmarks[0];
      
      // Draw eye landmarks as circles
      this.drawEyeLandmarks(canvasCtx, landmarks, LEFT_EYE_INDICES);
      this.drawEyeLandmarks(canvasCtx, landmarks, RIGHT_EYE_INDICES);

      // Draw status text
      if (this.lastResult) {
        this.drawStatusText(canvasCtx);
      }
    }

    canvasCtx.restore();
  }

  /**
   * Draw eye landmarks
   */
  private drawEyeLandmarks(
    ctx: CanvasRenderingContext2D,
    landmarks: any[],
    eyeIndices: number[]
  ): void {
    ctx.fillStyle = '#00FF00';
    
    eyeIndices.forEach(index => {
      const landmark = landmarks[index];
      const x = landmark.x * this.canvasElement!.width;
      const y = landmark.y * this.canvasElement!.height;
      
      // Draw small circle for each landmark
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
    });
  }

  /**
   * Draw status text on canvas
   */
  private drawStatusText(ctx: CanvasRenderingContext2D): void {
    if (!this.lastResult) return;

    const { eyeStatus, headOrientation, confidence } = this.lastResult;

    // Background for text
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(10, 10, 300, 130);

    // Status text
    ctx.fillStyle = eyeStatus === 'Closed' ? '#FF0000' : '#00FF00';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(`Eyes: ${eyeStatus}`, 20, 40);
    
    // EAR value
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.fillText(`EAR: ${confidence.toFixed(3)} (Threshold: ${this.earThreshold.toFixed(2)})`, 20, 65);

    // Head orientation
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.fillText(`Pitch: ${headOrientation.pitch}°`, 20, 65);
    ctx.fillText(`Yaw: ${headOrientation.yaw}°`, 20, 85);
    ctx.fillText(`Roll: ${headOrientation.roll}°`, 20, 105);
  }

  /**
   * Notify all callbacks with detection result
   */
  private notifyCallbacks(result: DetectionResult): void {
    this.callbacks.forEach(callback => {
      try {
        callback(result);
      } catch (error) {
        console.error('Error in detection callback:', error);
      }
    });
  }

  /**
   * Get current status
   */
  getStatus(): {
    isRunning: boolean;
    lastResult: DetectionResult | null;
  } {
    return {
      isRunning: this.isRunning,
      lastResult: this.lastResult
    };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopDetection();
    this.callbacks = [];
    this.faceMesh = null;
    this.videoElement = null;
    this.canvasElement = null;
  }
}

// Export singleton instance
export const drowsinessDetection = new DrowsinessDetectionService();
export default drowsinessDetection;
