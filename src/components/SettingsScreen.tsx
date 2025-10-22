import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ChevronLeft, 
  Volume2, 
  Vibrate, 
  Mic, 
  RotateCcw, 
  Play, 
  Info, 
  Shield, 
  LogOut, 
  Sun, 
  Moon,
  Bell,
  Camera,
  User,
  ChevronRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { toast } from 'sonner@2.0.3';
import type { Screen } from '../App';
import alarmService from '../services/alarmService';

interface SettingsScreenProps {
  settings: {
    sensitivity: number;
    eyeClosureThreshold: number;
    alarmSound: boolean;
    vibration: boolean;
    voiceAlert: boolean;
    alarmTone: string;
    // Distraction Detection Settings
    distractionDetection?: boolean;
    lookAwayThreshold?: number;
    distractionReminderInterval?: number;
    distractionAlertType?: 'voice' | 'sound' | 'vibration' | 'all';
    distractionAlertVolume?: number;
  };
  onSettingsChange: (settings: any) => void;
  onNavigate: (screen: Screen) => void;
  onLogout?: () => void;
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
}

export default function SettingsScreen({
  settings,
  onSettingsChange,
  onNavigate,
  onLogout,
  theme,
  onThemeChange
}: SettingsScreenProps) {
  const [isDetectionOpen, setIsDetectionOpen] = useState(true);
  const [isAlertOpen, setIsAlertOpen] = useState(true);
  const [isUserOpen, setIsUserOpen] = useState(true);

  const handleTestAlarm = async () => {
    // Configure alarm service with current settings
    alarmService.updateSettings({
      enabled: settings.alarmSound,
      volume: 80,
      tone: settings.alarmTone as any,
      vibration: settings.vibration,
      voiceAlert: settings.voiceAlert
    });

    // Play test alarm
    await alarmService.testAlarm();
    
    toast.error('⚠️ Test Alarm!', {
      description: `Playing ${settings.alarmTone} alarm`,
      duration: 3000
    });
  };

  const handleReset = () => {
    onSettingsChange({
      sensitivity: 50,
      eyeClosureThreshold: 3,
      alarmSound: true,
      vibration: true,
      voiceAlert: true,
      alarmTone: 'voice',
      // Distraction Detection defaults
      distractionDetection: true,
      lookAwayThreshold: 5,
      distractionReminderInterval: 6,
      distractionAlertType: 'voice',
      distractionAlertVolume: 0.8
    });
    toast.success('Settings reset to default');
  };

  // Preview distraction alert
  const previewDistractionAlert = (type: 'voice' | 'sound' | 'vibration' | 'all', volume: number) => {
    switch (type) {
      case 'voice':
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance('Please look forward');
          utterance.rate = 1.2;
          utterance.pitch = 1.0;
          utterance.volume = volume;
          window.speechSynthesis.speak(utterance);
        }
        break;
      case 'sound':
        try {
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.value = 1000;
          oscillator.type = 'sine';
          
          gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
          console.error('Failed to play sound:', error);
        }
        break;
      case 'vibration':
        if ('vibrate' in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
        break;
      case 'all':
        previewDistractionAlert('voice', volume);
        previewDistractionAlert('sound', volume);
        previewDistractionAlert('vibration', volume);
        break;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-gray-50 light:via-white light:to-gray-50 p-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNavigate('home')}
          className="hover:bg-[#00AEEF]/10"
        >
          <ChevronLeft className="w-6 h-6 text-[#00AEEF]" />
        </Button>
        <h1 className="text-xl text-white dark:text-white light:text-gray-900">Settings</h1>
        <div className="w-10" />
      </div>

      <div className="space-y-4">
        {/* Detection Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isDetectionOpen} onOpenChange={setIsDetectionOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 dark:hover:bg-[#00AEEF]/5 light:hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <Camera className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Detection Settings</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Adjust detection sensitivity
                    </p>
                  </div>
                </div>
                {isDetectionOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5">
            
            <div className="space-y-6">
              {/* Sensitivity Slider */}
              <div>
                <div className="flex justify-between mb-3">
                  <span className="text-sm text-gray-400">Sensitivity</span>
                  <span className="text-sm text-[#00AEEF]">
                    {settings.sensitivity}%
                  </span>
                </div>
                <Slider
                  value={[settings.sensitivity]}
                  onValueChange={([value]) =>
                    onSettingsChange({ ...settings, sensitivity: value })
                  }
                  min={0}
                  max={100}
                  step={1}
                  className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                />
                <div className="flex justify-between mt-2 text-xs text-gray-500">
                  <span>Low</span>
                  <span>High</span>
                </div>
              </div>

              {/* Eye Closure Threshold */}
              <div>
                <div className="flex justify-between mb-3">
                  <span className="text-sm text-gray-400">Eye-Closure Time Threshold</span>
                  <span className="text-sm text-[#00AEEF]">
                    {settings.eyeClosureThreshold}s
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  How long eyes must stay closed before alarm triggers
                </p>
                <Slider
                  value={[settings.eyeClosureThreshold]}
                  onValueChange={([value]) =>
                    onSettingsChange({ ...settings, eyeClosureThreshold: value })
                  }
                  min={1}
                  max={15}
                  step={0.5}
                  className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                />
                <div className="flex justify-between mt-2 text-xs text-gray-500">
                  <span>1s (Very Sensitive)</span>
                  <span>15s (Less Sensitive)</span>
                </div>
              </div>
            </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Alert Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isAlertOpen} onOpenChange={setIsAlertOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 dark:hover:bg-[#00AEEF]/5 light:hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Alert Settings</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Configure alert preferences
                    </p>
                  </div>
                </div>
                {isAlertOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5"  >

            <div className="space-y-4">
              {/* Alarm Sound */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/10 flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div>
                    <div className="text-sm">Alarm Sound</div>
                    <div className="text-xs text-gray-500">Play audio alert</div>
                  </div>
                </div>
                <Switch
                  checked={settings.alarmSound}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ ...settings, alarmSound: checked })
                  }
                />
              </div>

              <Separator className="bg-[#00AEEF]/10" />

              {/* Vibration */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/10 flex items-center justify-center">
                    <Vibrate className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div>
                    <div className="text-sm">Vibration</div>
                    <div className="text-xs text-gray-500">Vibrate on alert</div>
                  </div>
                </div>
                <Switch
                  checked={settings.vibration}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ ...settings, vibration: checked })
                  }
                />
              </div>

              <Separator className="bg-[#00AEEF]/10" />

              {/* Voice Alert */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/10 flex items-center justify-center">
                    <Mic className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div>
                    <div className="text-sm">Voice Alert</div>
                    <div className="text-xs text-gray-500">Spoken warning</div>
                  </div>
                </div>
                <Switch
                  checked={settings.voiceAlert}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ ...settings, voiceAlert: checked })
                  }
                />
              </div>

              <Separator className="bg-[#00AEEF]/10" />

              {/* Dark/Light Theme */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/10 flex items-center justify-center">
                    {theme === 'dark' ? (
                      <Moon className="w-5 h-5 text-[#00AEEF]" />
                    ) : (
                      <Sun className="w-5 h-5 text-[#00AEEF]" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm text-white dark:text-white light:text-gray-900">
                      {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                    </div>
                    <div className="text-xs text-gray-500">Toggle theme</div>
                  </div>
                </div>
                <Switch
                  checked={theme === 'dark'}
                  onCheckedChange={(checked) =>
                    onThemeChange(checked ? 'dark' : 'light')
                  }
                />
              </div>

              <Separator className="bg-[#00AEEF]/10" />

              {/* Alarm Tone Selection */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Alarm Tone</label>
                <Select
                  value={settings.alarmTone}
                  onValueChange={(value) => {
                    onSettingsChange({ ...settings, alarmTone: value });
                    // Play preview of selected tone
                    const alarmService = (window as any).alarmService;
                    if (alarmService) {
                      alarmService.updateSettings({ tone: value });
                      alarmService.playAlarm();
                    }
                  }}
                >
                  <SelectTrigger className="bg-[#0f1419] border-[#00AEEF]/30 rounded-xl h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                    <SelectItem value="beep">Classic Beep</SelectItem>
                    <SelectItem value="siren">Emergency Siren</SelectItem>
                    <SelectItem value="chime">Gentle Chime</SelectItem>
                    <SelectItem value="horn">Car Horn</SelectItem>
                    <SelectItem value="voice">Voice Warning</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Link to Advanced Alert Settings */}
              <Separator className="bg-[#00AEEF]/10 my-4" />
              
              <button
                onClick={() => onNavigate('alertSettings')}
                className="w-full flex items-center justify-between p-3 hover:bg-[#00AEEF]/10 dark:hover:bg-[#00AEEF]/10 light:hover:bg-[#00AEEF]/10 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-[#00AEEF]" />
                  <div className="text-left">
                    <span className="text-sm text-white dark:text-white light:text-gray-900">Advanced Alert Settings</span>
                    <p className="text-xs text-gray-500">Emergency contacts, intervals & more</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-500" />
              </button>
            </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Distraction Detection Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible defaultOpen={true}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 dark:hover:bg-[#00AEEF]/5 light:hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[#00AEEF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Distraction Detection</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Look Forward Reminder settings
                    </p>
                  </div>
                </div>
                <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5">
                  <div className="space-y-6">
                    {/* Enable/Disable Distraction Detection */}
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-white">Enable Distraction Detection</div>
                        <div className="text-xs text-gray-500">Alert when looking away from road</div>
                      </div>
                      <Switch
                        checked={settings.distractionDetection !== false}
                        onCheckedChange={(checked) =>
                          onSettingsChange({ ...settings, distractionDetection: checked })
                        }
                      />
                    </div>

                    <Separator className="bg-[#00AEEF]/10" />

                    {/* Look Away Delay Threshold */}
                    <div>
                      <div className="flex justify-between mb-3">
                        <span className="text-sm text-gray-400">Delay Before Alert</span>
                        <span className="text-sm text-[#00AEEF]">
                          {settings.lookAwayThreshold || 5}s
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mb-3">
                        How long you can look away before reminder triggers
                      </div>
                      <Slider
                        value={[settings.lookAwayThreshold || 5]}
                        onValueChange={([value]) =>
                          onSettingsChange({ ...settings, lookAwayThreshold: value })
                        }
                        min={1}
                        max={10}
                        step={0.5}
                        className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                      />
                      <div className="flex justify-between mt-2 text-xs text-gray-500">
                        <span>1s (Very Sensitive)</span>
                        <span>10s (Less Sensitive)</span>
                      </div>
                    </div>

                    {/* Alert Repeat Interval */}
                    <div>
                      <div className="flex justify-between mb-3">
                        <span className="text-sm text-gray-400">Alert Repeat Interval</span>
                        <span className="text-sm text-[#00AEEF]">
                          {settings.distractionReminderInterval || 6}s
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mb-3">
                        Time between repeated reminders if still looking away
                      </div>
                      <Slider
                        value={[settings.distractionReminderInterval || 6]}
                        onValueChange={([value]) =>
                          onSettingsChange({ ...settings, distractionReminderInterval: value })
                        }
                        min={3}
                        max={15}
                        step={1}
                        className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                      />
                      <div className="flex justify-between mt-2 text-xs text-gray-500">
                        <span>3s (Frequent)</span>
                        <span>15s (Less Frequent)</span>
                      </div>
                    </div>

                    {/* Alert Type */}
                    <div>
                      <div className="flex justify-between mb-3">
                        <span className="text-sm text-gray-400">Alert Type</span>
                      </div>
                      <Select
                        value={settings.distractionAlertType || 'voice'}
                        onValueChange={(value) => {
                          onSettingsChange({ ...settings, distractionAlertType: value });
                          // Play preview of selected alert type
                          previewDistractionAlert(value, settings.distractionAlertVolume || 0.8);
                        }}
                      >
                        <SelectTrigger className="bg-[#0f1419] border-[#00AEEF]/30 rounded-xl h-12">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                          <SelectItem value="voice">Voice Alert</SelectItem>
                          <SelectItem value="sound">Sound Beep</SelectItem>
                          <SelectItem value="vibration">Vibration Only</SelectItem>
                          <SelectItem value="all">All Alerts</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Alert Volume */}
                    <div>
                      <div className="flex justify-between mb-3">
                        <span className="text-sm text-gray-400">Alert Volume</span>
                        <span className="text-sm text-[#00AEEF]">
                          {((settings.distractionAlertVolume || 0.8) * 100).toFixed(0)}%
                        </span>
                      </div>
                      <Slider
                        value={[(settings.distractionAlertVolume || 0.8) * 100]}
                        onValueChange={([value]) =>
                          onSettingsChange({ ...settings, distractionAlertVolume: value / 100 })
                        }
                        min={0}
                        max={100}
                        step={5}
                        className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                      />
                      <div className="flex justify-between mt-2 text-xs text-gray-500">
                        <span>Muted</span>
                        <span>Loud</span>
                      </div>
                    </div>

                    {/* Info Box */}
                    <div className="bg-[#00AEEF]/10 border border-[#00AEEF]/30 rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-[#00AEEF] mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-gray-300">
                          <p className="font-medium mb-1">How it works:</p>
                          <ul className="space-y-1 list-disc list-inside text-gray-400">
                            <li>Monitors if your face/eyes are visible</li>
                            <li>Tracks head orientation (looking away &gt;30°)</li>
                            <li>Reminds you to look forward after delay</li>
                            <li>Repeats reminder if still distracted</li>
                            <li>Stops when you look forward again</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3"
        >
          <Button
            onClick={handleTestAlarm}
            className="flex-1 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-2xl h-12 shadow-[0_4px_16px_rgba(0,174,239,0.3)]"
          >
            <Play className="w-5 h-5 mr-2" />
            Test Alarm
          </Button>
          <Button
            onClick={handleReset}
            variant="outline"
            className="flex-1 bg-[#1a1f2e] border-[#00AEEF]/30 hover:bg-[#00AEEF]/10 rounded-2xl h-12"
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Reset Default
          </Button>
        </motion.div>

        {/* User & Safety Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isUserOpen} onOpenChange={setIsUserOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 dark:hover:bg-[#00AEEF]/5 light:hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <User className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">User & Safety</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Privacy & information
                    </p>
                  </div>
                </div>
                {isUserOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5">
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between p-3 hover:bg-[#00AEEF]/10 dark:hover:bg-[#00AEEF]/10 light:hover:bg-[#00AEEF]/10 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-[#00AEEF]" />
                  <span className="text-sm text-white dark:text-white light:text-gray-900">Privacy Policy</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-500" />
              </button>

              <Separator className="bg-[#00AEEF]/10" />

              <button className="w-full flex items-center justify-between p-3 hover:bg-[#00AEEF]/10 dark:hover:bg-[#00AEEF]/10 light:hover:bg-[#00AEEF]/10 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <Info className="w-5 h-5 text-[#00AEEF]" />
                  <span className="text-sm text-white dark:text-white light:text-gray-900">About Vigil Drive</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-500" />
              </button>
            </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Logout Button */}
        {onLogout && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Button
              onClick={onLogout}
              variant="outline"
              className="w-full h-12 bg-red-950/20 border-red-500/30 hover:bg-red-950/30 text-red-400 rounded-2xl"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Logout
            </Button>
          </motion.div>
        )}

        {/* Version Info */}
        <div className="text-center text-xs text-gray-600 pb-4 mt-6">
          Vigil Drive v1.0.0 • Build 2025.10.15
        </div>
      </div>
    </div>
  );
}
