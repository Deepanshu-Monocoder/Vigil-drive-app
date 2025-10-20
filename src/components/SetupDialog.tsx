import { useState } from 'react';
import { motion } from 'motion/react';
import { X, Phone, Volume2, Car, MapPin, Sun, Moon, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { toast } from 'sonner@2.0.3';

interface SetupDialogProps {
  onComplete: (setupData: any) => void;
  onSkip: () => void;
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  isGuestMode?: boolean;
  currentProfile?: any;
}

export default function SetupDialog({ onComplete, onSkip, theme, onThemeChange, isGuestMode, currentProfile }: SetupDialogProps) {
  const [setupData, setSetupData] = useState({
    phone: currentProfile?.phone || '',
    emergencyContact: currentProfile?.emergencyContact || '',
    alertMode: currentProfile?.alertMode || 'sound',
    driverType: currentProfile?.driverType?.toLowerCase() || 'commuter',
    vehicleType: currentProfile?.vehicleType?.toLowerCase() || 'car',
    region: currentProfile?.region || 'en-IN',
    autoStart: currentProfile?.autoStart || false
  });

  const handleSave = () => {
    if (!isGuestMode && !setupData.phone) {
      toast.error('Please enter your phone number');
      return;
    }
    if (!setupData.emergencyContact) {
      toast.error('Please enter an emergency contact number');
      return;
    }
    toast.success('Safety profile saved successfully!');
    setTimeout(() => {
      onComplete(setupData);
    }, 1000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* Blurred Background */}
      <div className="absolute inset-0 bg-black/80" onClick={onSkip} />

      {/* Dialog Card */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="relative z-10 w-full max-w-md max-h-[85vh] overflow-y-auto"
      >
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-2 border-[#00AEEF]/40 p-6 shadow-[0_0_60px_rgba(0,174,239,0.4)]">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-[#00AEEF]" />
                </div>
                <h2 className="text-xl text-[#00AEEF]">Setup Your Safety Profile</h2>
              </div>
              <p className="text-sm text-gray-400">
                Add emergency details to help Vigil Drive keep you safer on the road.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onSkip}
              className="hover:bg-[#00AEEF]/10 -mt-2 -mr-2"
            >
              <X className="w-5 h-5 text-gray-400" />
            </Button>
          </div>

          <Separator className="bg-[#00AEEF]/10 my-4" />

          {/* Form */}
          <div className="space-y-5">
            {/* Phone Number (only for non-guest users) */}
            {!isGuestMode && (
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-gray-300 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#00AEEF]" />
                  Your Phone Number
                  <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+91 XXXXX XXXXX"
                  value={setupData.phone}
                  onChange={(e) =>
                    setSetupData({ ...setupData, phone: e.target.value })
                  }
                  className="h-12 bg-[#0f1419] border-[#00AEEF]/20 focus:border-[#00AEEF] rounded-xl"
                  required
                />
                <p className="text-xs text-gray-500">Indian format: +91 followed by 10 digits</p>
              </div>
            )}

            {/* Emergency Contact */}
            <div className="space-y-2">
              <Label htmlFor="emergency" className="text-gray-300 flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#00AEEF]" />
                Emergency Contact Number
                <span className="text-red-400">*</span>
              </Label>
              <Input
                id="emergency"
                type="tel"
                placeholder="+91 XXXXX XXXXX"
                value={setupData.emergencyContact}
                onChange={(e) =>
                  setSetupData({ ...setupData, emergencyContact: e.target.value })
                }
                className="h-12 bg-[#0f1419] border-[#00AEEF]/20 focus:border-[#00AEEF] rounded-xl"
                required
              />
              <p className="text-xs text-gray-500">Indian format: +91 followed by 10 digits</p>
            </div>

            {/* Preferred Alert Mode */}
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#00AEEF]" />
                Preferred Alert Mode
              </Label>
              <RadioGroup
                value={setupData.alertMode}
                onValueChange={(value) =>
                  setSetupData({ ...setupData, alertMode: value })
                }
                className="space-y-2"
              >
                <div className="flex items-center space-x-3 bg-[#0f1419]/50 p-3 rounded-xl border border-[#00AEEF]/10 hover:border-[#00AEEF]/30 transition-colors">
                  <RadioGroupItem value="sound" id="sound" />
                  <Label htmlFor="sound" className="flex-1 cursor-pointer">
                    Sound
                  </Label>
                </div>
                <div className="flex items-center space-x-3 bg-[#0f1419]/50 p-3 rounded-xl border border-[#00AEEF]/10 hover:border-[#00AEEF]/30 transition-colors">
                  <RadioGroupItem value="vibration" id="vibration" />
                  <Label htmlFor="vibration" className="flex-1 cursor-pointer">
                    Vibration
                  </Label>
                </div>
                <div className="flex items-center space-x-3 bg-[#0f1419]/50 p-3 rounded-xl border border-[#00AEEF]/10 hover:border-[#00AEEF]/30 transition-colors">
                  <RadioGroupItem value="voice" id="voice" />
                  <Label htmlFor="voice" className="flex-1 cursor-pointer">
                    Voice
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Driver Type */}
            <div className="space-y-2">
              <Label htmlFor="driverType" className="text-gray-300 flex items-center gap-2">
                <Car className="w-4 h-4 text-[#00AEEF]" />
                Driver Type
              </Label>
              <Select
                value={setupData.driverType}
                onValueChange={(value) =>
                  setSetupData({ ...setupData, driverType: value })
                }
              >
                <SelectTrigger className="h-12 bg-[#0f1419] border-[#00AEEF]/30 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                  <SelectItem value="commuter">Commuter</SelectItem>
                  <SelectItem value="night-shift">Night-Shift</SelectItem>
                  <SelectItem value="long-distance">Long-Distance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Vehicle Type */}
            <div className="space-y-2">
              <Label htmlFor="vehicleType" className="text-gray-300 flex items-center gap-2">
                <Car className="w-4 h-4 text-[#00AEEF]" />
                Vehicle Type
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {['Car', 'Truck', 'Bike', 'Bus'].map((vehicle) => (
                  <button
                    key={vehicle}
                    type="button"
                    onClick={() =>
                      setSetupData({ ...setupData, vehicleType: vehicle.toLowerCase() })
                    }
                    className={`p-3 rounded-xl border transition-all ${
                      setupData.vehicleType === vehicle.toLowerCase()
                        ? 'bg-[#00AEEF]/20 border-[#00AEEF] text-[#00AEEF]'
                        : 'bg-[#0f1419]/50 border-[#00AEEF]/10 hover:border-[#00AEEF]/30'
                    }`}
                  >
                    {vehicle}
                  </button>
                ))}
              </div>
            </div>

            {/* Region / Language */}
            <div className="space-y-2">
              <Label htmlFor="region" className="text-gray-300 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#00AEEF]" />
                Region / Language
              </Label>
              <Select
                value={setupData.region}
                onValueChange={(value) =>
                  setSetupData({ ...setupData, region: value })
                }
              >
                <SelectTrigger className="h-12 bg-[#0f1419] border-[#00AEEF]/30 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                  <SelectItem value="en-IN">English (India)</SelectItem>
                  <SelectItem value="hi-IN">हिन्दी (Hindi)</SelectItem>
                  <SelectItem value="en-US">English (US)</SelectItem>
                  <SelectItem value="en-GB">English (UK)</SelectItem>
                  <SelectItem value="es-ES">Español</SelectItem>
                  <SelectItem value="fr-FR">Français</SelectItem>
                  <SelectItem value="de-DE">Deutsch</SelectItem>
                  <SelectItem value="zh-CN">中文</SelectItem>
                  <SelectItem value="ja-JP">日本語</SelectItem>
                  <SelectItem value="ar-SA">العربية</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Auto-Start Detection */}
            <div className="flex items-center justify-between bg-[#0f1419]/50 p-4 rounded-xl border border-[#00AEEF]/10">
              <div>
                <Label className="text-gray-300">Auto-Start Detection</Label>
                <p className="text-xs text-gray-500 mt-1">
                  Start monitoring when app opens
                </p>
              </div>
              <Switch
                checked={setupData.autoStart}
                onCheckedChange={(checked) =>
                  setSetupData({ ...setupData, autoStart: checked })
                }
              />
            </div>

            {/* Theme Choice */}
            <div className="space-y-3">
              <Label className="text-gray-300">Theme Choice</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onThemeChange('dark')}
                  className={`p-4 rounded-xl border transition-all ${
                    theme === 'dark'
                      ? 'bg-[#00AEEF]/20 border-[#00AEEF]'
                      : 'bg-[#0f1419]/50 border-[#00AEEF]/10 hover:border-[#00AEEF]/30'
                  }`}
                >
                  <Moon className={`w-6 h-6 mx-auto mb-2 ${theme === 'dark' ? 'text-[#00AEEF]' : 'text-gray-400'}`} />
                  <span className="text-sm">Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => onThemeChange('light')}
                  className={`p-4 rounded-xl border transition-all ${
                    theme === 'light'
                      ? 'bg-[#00AEEF]/20 border-[#00AEEF]'
                      : 'bg-[#0f1419]/50 border-[#00AEEF]/10 hover:border-[#00AEEF]/30'
                  }`}
                >
                  <Sun className={`w-6 h-6 mx-auto mb-2 ${theme === 'light' ? 'text-[#00AEEF]' : 'text-gray-400'}`} />
                  <span className="text-sm">Light</span>
                </button>
              </div>
            </div>
          </div>

          <Separator className="bg-[#00AEEF]/10 my-6" />

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleSave}
              className="w-full h-12 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-xl shadow-[0_4px_20px_rgba(0,174,239,0.4)]"
            >
              Save Profile
            </Button>
            <Button
              onClick={onSkip}
              variant="outline"
              className="w-full h-12 bg-[#1a1f2e] border-[#00AEEF]/20 hover:bg-[#00AEEF]/5 rounded-xl text-gray-400"
            >
              Skip — I'll do this later
            </Button>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
