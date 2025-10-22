/**
 * Alarm Service
 * Handles alarm sounds, vibrations, and alerts
 */

import alertManager from './alertManager';

export type AlarmTone = 'beep' | 'siren' | 'chime' | 'horn' | 'voice';

interface AlarmSettings {
  enabled: boolean;
  volume: number; // 0-100
  tone: AlarmTone;
  vibration: boolean;
  voiceAlert: boolean;
}

class AlarmService {
  private audioContext: AudioContext | null = null;
  private currentSound: OscillatorNode | null = null;
  private isPlaying: boolean = false;
  private isContinuousAlarm: boolean = false;
  private alarmLoopTimer: NodeJS.Timeout | null = null;
  private settings: AlarmSettings = {
    enabled: true,
    volume: 80,
    tone: 'beep',
    vibration: true,
    voiceAlert: false
  };

  constructor() {
    // Initialize audio context on first user interaction
    if (typeof window !== 'undefined') {
      this.initAudioContext();
    }
  }

  private initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.error('Failed to create AudioContext:', error);
    }
  }

  /**
   * Update alarm settings
   */
  updateSettings(settings: Partial<AlarmSettings>) {
    this.settings = { ...this.settings, ...settings };
  }

  /**
   * Get current settings
   */
  getSettings(): AlarmSettings {
    return { ...this.settings };
  }

  /**
   * Play alarm sound based on selected tone (single play)
   */
  async playAlarm(): Promise<void> {
    if (!this.settings.enabled || this.isPlaying) {
      return;
    }

    try {
      this.isPlaying = true;

      // Ensure audio context is running
      if (this.audioContext && this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Play sound based on tone
      switch (this.settings.tone) {
        case 'beep':
          await this.playBeep();
          break;
        case 'siren':
          await this.playSiren();
          break;
        case 'chime':
          await this.playChime();
          break;
        case 'horn':
          await this.playHorn();
          break;
        case 'voice':
          await this.playVoiceWarning();
          break;
      }

      // Trigger vibration if enabled
      if (this.settings.vibration) {
        this.vibrate();
      }

    } catch (error) {
      console.error('Failed to play alarm:', error);
    } finally {
      this.isPlaying = false;
    }
  }

  /**
   * Start continuous alarm that loops until stopped
   * This has highest priority and will stop any other alerts
   */
  async startContinuousAlarm(): Promise<void> {
    if (!this.settings.enabled || this.isContinuousAlarm) {
      return;
    }

    console.log('🚨 Starting continuous alarm (DROWSINESS - HIGHEST PRIORITY)...');
    
    // Stop any active alerts from AlertManager (drowsiness takes priority)
    if (alertManager.isActive()) {
      console.log('⚠️ Stopping active alert to play drowsiness alarm (higher priority)');
      alertManager.stopAll();
    }
    
    this.isContinuousAlarm = true;

    // Play alarm immediately
    await this.playAlarmOnce();

    // Schedule next alarm play
    this.scheduleNextAlarm();
  }

  /**
   * Stop continuous alarm
   */
  stopContinuousAlarm(): void {
    if (!this.isContinuousAlarm) {
      return;
    }

    console.log('🔇 Stopping continuous drowsiness alarm');
    this.isContinuousAlarm = false;

    // Clear any scheduled alarm
    if (this.alarmLoopTimer) {
      clearTimeout(this.alarmLoopTimer);
      this.alarmLoopTimer = null;
    }

    // Stop current sound
    this.stopAlarm();
    
    // Note: We don't stop AlertManager here as distraction alerts should resume after drowsiness is handled
  }

  /**
   * Check if continuous alarm is currently playing
   */
  isContinuousAlarmPlaying(): boolean {
    return this.isContinuousAlarm;
  }

  /**
   * Schedule next alarm in the loop
   */
  private scheduleNextAlarm(): void {
    if (!this.isContinuousAlarm) {
      return;
    }

    // Get duration based on tone (time until next play)
    const delay = this.getAlarmDuration() + 500; // Add 500ms gap between loops

    this.alarmLoopTimer = setTimeout(async () => {
      if (this.isContinuousAlarm) {
        await this.playAlarmOnce();
        this.scheduleNextAlarm(); // Schedule next iteration
      }
    }, delay);
  }

  /**
   * Play one instance of the alarm sound
   */
  private async playAlarmOnce(): Promise<void> {
    if (!this.settings.enabled) {
      return;
    }

    try {
      this.isPlaying = true;

      // Ensure audio context is running
      if (this.audioContext && this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Play sound based on tone
      switch (this.settings.tone) {
        case 'beep':
          await this.playBeep();
          break;
        case 'siren':
          await this.playSiren();
          break;
        case 'chime':
          await this.playChime();
          break;
        case 'horn':
          await this.playHorn();
          break;
        case 'voice':
          await this.playVoiceWarning();
          break;
      }

      // Trigger vibration if enabled
      if (this.settings.vibration) {
        this.vibrate();
      }

    } catch (error) {
      console.error('Failed to play alarm:', error);
    } finally {
      this.isPlaying = false;
    }
  }

  /**
   * Get duration of alarm sound in milliseconds
   */
  private getAlarmDuration(): number {
    switch (this.settings.tone) {
      case 'beep':
        return 1200; // 3 beeps with gaps
      case 'siren':
        return 2000;
      case 'chime':
        return 1500;
      case 'horn':
        return 1000;
      case 'voice':
        return 4000;
      default:
        return 1500;
    }
  }

  /**
   * Stop currently playing alarm sound
   */
  stopAlarm(): void {
    if (this.currentSound) {
      try {
        this.currentSound.stop();
        this.currentSound.disconnect();
        this.currentSound = null;
      } catch (error) {
        console.error('Error stopping alarm:', error);
      }
    }
    
    // Stop speech synthesis if playing
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    
    this.isPlaying = false;
  }

  /**
   * Play classic beep sound
   */
  private async playBeep(): Promise<void> {
    if (!this.audioContext) return;

    const duration = 0.3;
    const frequency = 800;
    
    for (let i = 0; i < 3; i++) {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      
      const volume = this.settings.volume / 100;
      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
      
      oscillator.start(this.audioContext.currentTime + (i * 0.4));
      oscillator.stop(this.audioContext.currentTime + (i * 0.4) + duration);
    }

    await this.wait(1200);
  }

  /**
   * Play emergency siren sound
   */
  private async playSiren(): Promise<void> {
    if (!this.audioContext) return;

    const duration = 2.0;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Siren effect: frequency modulation
    oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
    oscillator.frequency.linearRampToValueAtTime(1000, this.audioContext.currentTime + duration / 2);
    oscillator.frequency.linearRampToValueAtTime(400, this.audioContext.currentTime + duration);
    
    oscillator.type = 'sawtooth';
    
    const volume = this.settings.volume / 100;
    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    
    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);

    this.currentSound = oscillator;
    await this.wait(duration * 1000);
  }

  /**
   * Play gentle chime sound
   */
  private async playChime(): Promise<void> {
    if (!this.audioContext) return;

    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    const duration = 0.5;

    for (let i = 0; i < notes.length; i++) {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.value = notes[i];
      oscillator.type = 'sine';
      
      const volume = this.settings.volume / 100;
      gainNode.gain.setValueAtTime(volume * 0.7, this.audioContext.currentTime + (i * 0.3));
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + (i * 0.3) + duration);
      
      oscillator.start(this.audioContext.currentTime + (i * 0.3));
      oscillator.stop(this.audioContext.currentTime + (i * 0.3) + duration);
    }

    await this.wait(1200);
  }

  /**
   * Play car horn sound
   */
  private async playHorn(): Promise<void> {
    if (!this.audioContext) return;

    const duration = 0.6;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.frequency.value = 220; // Low frequency for horn
    oscillator.type = 'square';
    
    const volume = this.settings.volume / 100;
    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
    
    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);

    this.currentSound = oscillator;
    await this.wait(duration * 1000);
  }

  /**
   * Play voice warning using Speech Synthesis API
   */
  private async playVoiceWarning(): Promise<void> {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance('Warning! Driver drowsiness detected. Please pull over safely.');
      utterance.rate = 1.1;
      utterance.pitch = 1.0;
      utterance.volume = this.settings.volume / 100;
      
      window.speechSynthesis.speak(utterance);
      
      await this.wait(4000);
    } else {
      // Fallback to beep if speech synthesis not available
      await this.playBeep();
    }
  }

  /**
   * Trigger vibration (if supported)
   */
  private vibrate(): void {
    if ('vibrate' in navigator) {
      // Vibration pattern: vibrate for 500ms, pause 200ms, vibrate 500ms
      navigator.vibrate([500, 200, 500]);
    }
  }

  /**
   * Test alarm sound
   */
  async testAlarm(): Promise<void> {
    await this.playAlarm();
  }

  /**
   * Helper to wait for a specified duration
   */
  private wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopAlarm();
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
  }
}

// Export singleton instance
const alarmService = new AlarmService();
export default alarmService;
