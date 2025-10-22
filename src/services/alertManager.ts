/**
 * Alert Manager Service
 * Centralized alert controller that prevents interference between different alert types
 * Ensures only one alert plays at a time with proper priority handling
 */

export type AlertType = 'drowsiness' | 'distraction';
export type AlertMode = 'voice' | 'sound' | 'vibration' | 'all';

interface AlertRequest {
  type: AlertType;
  mode: AlertMode;
  message: string;
  volume: number;
  priority: number; // Higher number = higher priority
  timestamp: number;
}

interface AlertSettings {
  cooldownPeriod: number; // Minimum time between alerts (ms)
  allowQueue: boolean; // Whether to queue alerts or drop them
  maxQueueSize: number; // Maximum queued alerts
}

class AlertManager {
  private isAlertActive: boolean = false;
  private currentAlert: AlertRequest | null = null;
  private alertQueue: AlertRequest[] = [];
  private lastAlertEndTime: number = 0;
  private currentAudioContext: AudioContext | null = null;
  private currentOscillator: OscillatorNode | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  // Alert priorities (higher = more important)
  private readonly PRIORITY = {
    drowsiness: 10, // Highest priority
    distraction: 5   // Lower priority
  };

  // Default settings
  private settings: AlertSettings = {
    cooldownPeriod: 2000, // 2 second cooldown between alerts
    allowQueue: true,
    maxQueueSize: 2
  };

  constructor() {
    console.log('🎯 AlertManager initialized');
  }

  /**
   * Update alert manager settings
   */
  updateSettings(newSettings: Partial<AlertSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
    console.log('⚙️ AlertManager settings updated:', this.settings);
  }

  /**
   * Main method to trigger an alert
   * Handles priority, queuing, and conflict resolution
   */
  triggerAlert(
    type: AlertType,
    mode: AlertMode,
    message: string,
    volume: number = 0.8
  ): boolean {
    const priority = this.PRIORITY[type];
    const request: AlertRequest = {
      type,
      mode,
      message,
      volume,
      priority,
      timestamp: Date.now()
    };

    console.log(`🔔 [AlertManager] Alert request: ${type} (priority: ${priority})`);

    // Check cooldown period
    const timeSinceLastAlert = Date.now() - this.lastAlertEndTime;
    if (timeSinceLastAlert < this.settings.cooldownPeriod && this.lastAlertEndTime > 0) {
      console.log(`⏳ [AlertManager] In cooldown period (${(this.settings.cooldownPeriod - timeSinceLastAlert) / 1000}s remaining)`);
      return false;
    }

    // If no alert is active, play immediately
    if (!this.isAlertActive) {
      console.log(`✅ [AlertManager] No active alert, playing ${type} alert immediately`);
      this.playAlert(request);
      return true;
    }

    // An alert is already active
    console.log(`⚠️ [AlertManager] Alert blocked: ${this.currentAlert?.type} is currently active`);

    // Check priority - can we interrupt?
    if (this.currentAlert && request.priority > this.currentAlert.priority) {
      console.log(`🔄 [AlertManager] Higher priority alert (${type}) interrupting current alert (${this.currentAlert.type})`);
      this.stopAlert(false); // Stop current without cooldown
      this.playAlert(request);
      return true;
    }

    // Lower or equal priority - queue if allowed
    if (this.settings.allowQueue && this.alertQueue.length < this.settings.maxQueueSize) {
      console.log(`📥 [AlertManager] Queueing ${type} alert (queue size: ${this.alertQueue.length + 1})`);
      this.alertQueue.push(request);
      return false;
    }

    console.log(`❌ [AlertManager] Alert dropped: queue full or queuing disabled`);
    return false;
  }

  /**
   * Play the alert based on mode
   */
  private async playAlert(request: AlertRequest): Promise<void> {
    this.isAlertActive = true;
    this.currentAlert = request;

    console.log(`▶️ [AlertManager] Playing ${request.type} alert (mode: ${request.mode})`);
    console.log(`📊 [AlertManager] Active alert: ${request.type}, Queue size: ${this.alertQueue.length}`);

    switch (request.mode) {
      case 'voice':
        await this.playVoiceAlert(request.message, request.volume);
        break;
      case 'sound':
        await this.playSoundAlert(request.volume);
        break;
      case 'vibration':
        this.playVibrationAlert();
        break;
      case 'all':
        await this.playVoiceAlert(request.message, request.volume);
        await this.playSoundAlert(request.volume);
        this.playVibrationAlert();
        break;
    }
  }

  /**
   * Play voice alert using Speech Synthesis
   */
  private playVoiceAlert(message: string, volume: number): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        console.warn('⚠️ Speech synthesis not available');
        resolve();
        return;
      }

      // Cancel any existing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(message);
      utterance.rate = 1.2;
      utterance.pitch = 1.0;
      utterance.volume = volume;

      this.currentUtterance = utterance;

      utterance.onend = () => {
        console.log('✅ [AlertManager] Voice alert finished');
        this.currentUtterance = null;
        this.onAlertComplete();
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('❌ [AlertManager] Voice alert error:', event);
        this.currentUtterance = null;
        this.onAlertComplete();
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Play sound alert using Web Audio API
   */
  private playSoundAlert(volume: number): Promise<void> {
    return new Promise((resolve) => {
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) {
          console.warn('⚠️ Audio context not available');
          resolve();
          return;
        }

        const audioContext = new AudioContext();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        this.currentAudioContext = audioContext;
        this.currentOscillator = oscillator;

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 1000; // 1kHz beep
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);

        oscillator.onended = () => {
          console.log('✅ [AlertManager] Sound alert finished');
          this.currentOscillator = null;
          this.currentAudioContext = null;
          this.onAlertComplete();
          resolve();
        };

      } catch (error) {
        console.error('❌ [AlertManager] Sound alert error:', error);
        this.currentOscillator = null;
        this.currentAudioContext = null;
        resolve();
      }
    });
  }

  /**
   * Play vibration alert
   */
  private playVibrationAlert(): void {
    if ('vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
      console.log('📳 [AlertManager] Vibration alert triggered');
    } else {
      console.warn('⚠️ Vibration not supported');
    }
  }

  /**
   * Called when an alert completes playing
   */
  private onAlertComplete(): void {
    console.log('🏁 [AlertManager] Alert completed');

    this.isAlertActive = false;
    this.lastAlertEndTime = Date.now();
    
    const completedAlert = this.currentAlert;
    this.currentAlert = null;

    console.log(`📊 [AlertManager] Alert finished: ${completedAlert?.type}, Queue size: ${this.alertQueue.length}`);

    // Process queue if there are pending alerts
    if (this.alertQueue.length > 0) {
      // Wait for cooldown before playing next
      setTimeout(() => {
        const nextAlert = this.alertQueue.shift();
        if (nextAlert) {
          console.log(`▶️ [AlertManager] Playing queued alert: ${nextAlert.type}`);
          this.playAlert(nextAlert);
        }
      }, this.settings.cooldownPeriod);
    }
  }

  /**
   * Stop any currently playing alert
   */
  stopAlert(applyCooldown: boolean = true): void {
    if (!this.isAlertActive && !this.currentAlert) {
      return;
    }

    console.log(`🛑 [AlertManager] Stopping alert: ${this.currentAlert?.type}`);

    // Stop voice
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      this.currentUtterance = null;
    }

    // Stop sound
    if (this.currentOscillator) {
      try {
        this.currentOscillator.stop();
        this.currentOscillator.disconnect();
      } catch (e) {
        // Already stopped
      }
      this.currentOscillator = null;
    }

    if (this.currentAudioContext) {
      try {
        this.currentAudioContext.close();
      } catch (e) {
        // Already closed
      }
      this.currentAudioContext = null;
    }

    this.isAlertActive = false;
    this.currentAlert = null;

    if (applyCooldown) {
      this.lastAlertEndTime = Date.now();
    }

    console.log('✅ [AlertManager] Alert stopped successfully');
  }

  /**
   * Clear all queued alerts
   */
  clearQueue(): void {
    if (this.alertQueue.length > 0) {
      console.log(`🗑️ [AlertManager] Clearing ${this.alertQueue.length} queued alerts`);
      this.alertQueue = [];
    }
  }

  /**
   * Stop all alerts and clear queue
   */
  stopAll(): void {
    console.log('🛑 [AlertManager] Stopping all alerts and clearing queue');
    this.stopAlert(false);
    this.clearQueue();
  }

  /**
   * Check if an alert is currently active
   */
  isActive(): boolean {
    return this.isAlertActive;
  }

  /**
   * Get current alert info
   */
  getCurrentAlert(): { type: AlertType; mode: AlertMode } | null {
    if (!this.currentAlert) return null;
    return {
      type: this.currentAlert.type,
      mode: this.currentAlert.mode
    };
  }

  /**
   * Get queue status
   */
  getQueueStatus(): { size: number; alerts: Array<{ type: AlertType; priority: number }> } {
    return {
      size: this.alertQueue.length,
      alerts: this.alertQueue.map(a => ({ type: a.type, priority: a.priority }))
    };
  }
}

// Export singleton instance
const alertManager = new AlertManager();
export default alertManager;
