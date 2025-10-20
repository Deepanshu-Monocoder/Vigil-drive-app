import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ChevronLeft, 
  Volume2, 
  Bell, 
  Clock, 
  Phone, 
  Plus, 
  X, 
  Zap,
  Mic,
  Vibrate,
  MonitorCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { toast } from 'sonner@2.0.3';
import type { Screen } from '../App';

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

interface AlertSettings {
  alertTypes: {
    soundAlarm: boolean;
    voiceAlert: boolean;
    vibration: boolean;
    flashScreen: boolean;
  };
  alertVolume: number;
  repeatInterval: string;
  emergencyNotification: boolean;
  emergencyContacts: EmergencyContact[];
}

interface AlertSettingsScreenProps {
  onNavigate: (screen: Screen) => void;
  alertSettings: AlertSettings;
  onAlertSettingsChange: (settings: AlertSettings) => void;
}

export default function AlertSettingsScreen({ 
  onNavigate, 
  alertSettings,
  onAlertSettingsChange 
}: AlertSettingsScreenProps) {
  const [isAlertTypesOpen, setIsAlertTypesOpen] = useState(true);
  const [isVolumeOpen, setIsVolumeOpen] = useState(true);
  const [isIntervalOpen, setIsIntervalOpen] = useState(true);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(true);
  const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: 'family' });
  const [showAddContact, setShowAddContact] = useState(false);

  const handleTestSound = () => {
    toast.error('🔊 Test Alarm!', {
      description: `Volume: ${alertSettings.alertVolume}%`,
      duration: 2000
    });
  };

  const handleAddContact = () => {
    if (!newContact.name || !newContact.phone) {
      toast.error('Please enter name and phone number');
      return;
    }

    // Check for duplicate phone numbers
    const isDuplicate = alertSettings.emergencyContacts.some(
      contact => contact.phone === newContact.phone
    );
    
    if (isDuplicate) {
      toast.error('This phone number is already added');
      return;
    }

    if (alertSettings.emergencyContacts.length >= 5) {
      toast.error('Maximum 5 contacts allowed');
      return;
    }

    const contact: EmergencyContact = {
      id: Date.now().toString(),
      ...newContact
    };

    onAlertSettingsChange({
      ...alertSettings,
      emergencyContacts: [...alertSettings.emergencyContacts, contact]
    });

    setNewContact({ name: '', phone: '', relationship: 'family' });
    setShowAddContact(false);
    toast.success('Emergency contact added');
  };

  const handleRemoveContact = (id: string) => {
    onAlertSettingsChange({
      ...alertSettings,
      emergencyContacts: alertSettings.emergencyContacts.filter(c => c.id !== id)
    });
    toast.success('Contact removed');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-gray-50 light:via-white light:to-gray-50 p-6 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNavigate('settings')}
          className="hover:bg-[#00AEEF]/10"
        >
          <ChevronLeft className="w-6 h-6 text-[#00AEEF]" />
        </Button>
        <h1 className="text-xl text-white dark:text-white light:text-gray-900">Alert Settings</h1>
        <div className="w-10" />
      </div>

      <div className="space-y-4">
        {/* Alert Types Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isAlertTypesOpen} onOpenChange={setIsAlertTypesOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Alert Type</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Choose how you want to be alerted
                    </p>
                  </div>
                </div>
                {isAlertTypesOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5 space-y-4">
                  {/* Sound Alarm */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="soundAlarm"
                        checked={alertSettings.alertTypes.soundAlarm}
                        onCheckedChange={(checked) =>
                          onAlertSettingsChange({
                            ...alertSettings,
                            alertTypes: { ...alertSettings.alertTypes, soundAlarm: !!checked }
                          })
                        }
                      />
                      <Label htmlFor="soundAlarm" className="flex items-center gap-2 cursor-pointer">
                        <Volume2 className="w-4 h-4 text-[#00AEEF]" />
                        <span className="text-sm text-white dark:text-white light:text-gray-900">Sound Alarm</span>
                      </Label>
                    </div>
                  </div>

                  <Separator className="bg-[#00AEEF]/10" />

                  {/* Voice Alert */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="voiceAlert"
                        checked={alertSettings.alertTypes.voiceAlert}
                        onCheckedChange={(checked) =>
                          onAlertSettingsChange({
                            ...alertSettings,
                            alertTypes: { ...alertSettings.alertTypes, voiceAlert: !!checked }
                          })
                        }
                      />
                      <Label htmlFor="voiceAlert" className="flex items-center gap-2 cursor-pointer">
                        <Mic className="w-4 h-4 text-[#00AEEF]" />
                        <span className="text-sm text-white dark:text-white light:text-gray-900">Voice Alert</span>
                      </Label>
                    </div>
                  </div>

                  <Separator className="bg-[#00AEEF]/10" />

                  {/* Vibration */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="vibration"
                        checked={alertSettings.alertTypes.vibration}
                        onCheckedChange={(checked) =>
                          onAlertSettingsChange({
                            ...alertSettings,
                            alertTypes: { ...alertSettings.alertTypes, vibration: !!checked }
                          })
                        }
                      />
                      <Label htmlFor="vibration" className="flex items-center gap-2 cursor-pointer">
                        <Vibrate className="w-4 h-4 text-[#00AEEF]" />
                        <span className="text-sm text-white dark:text-white light:text-gray-900">Vibration</span>
                      </Label>
                    </div>
                  </div>

                  <Separator className="bg-[#00AEEF]/10" />

                  {/* Flash Screen */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="flashScreen"
                        checked={alertSettings.alertTypes.flashScreen}
                        onCheckedChange={(checked) =>
                          onAlertSettingsChange({
                            ...alertSettings,
                            alertTypes: { ...alertSettings.alertTypes, flashScreen: !!checked }
                          })
                        }
                      />
                      <Label htmlFor="flashScreen" className="flex items-center gap-2 cursor-pointer">
                        <Zap className="w-4 h-4 text-[#00AEEF]" />
                        <span className="text-sm text-white dark:text-white light:text-gray-900">Flash Screen</span>
                      </Label>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Alert Volume Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isVolumeOpen} onOpenChange={setIsVolumeOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Alert Volume</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Adjust alarm loudness
                    </p>
                  </div>
                </div>
                {isVolumeOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5 space-y-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Volume</span>
                    <span className="text-sm text-[#00AEEF]">{alertSettings.alertVolume}%</span>
                  </div>
                  <Slider
                    value={[alertSettings.alertVolume]}
                    onValueChange={([value]) =>
                      onAlertSettingsChange({ ...alertSettings, alertVolume: value })
                    }
                    min={0}
                    max={100}
                    step={5}
                    className="[&_[role=slider]]:bg-[#00AEEF] [&_[role=slider]]:border-[#00AEEF] [&_[role=slider]]:shadow-[0_0_10px_rgba(0,174,239,0.5)]"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Silent</span>
                    <span>Max</span>
                  </div>
                  <Button
                    onClick={handleTestSound}
                    variant="outline"
                    className="w-full bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 rounded-xl h-10 text-white dark:text-white light:text-gray-900"
                  >
                    <Volume2 className="w-4 h-4 mr-2" />
                    Test Volume
                  </Button>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Repeat Interval Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isIntervalOpen} onOpenChange={setIsIntervalOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-[#00AEEF]" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Repeated Alert Interval</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Time between repeated alerts
                    </p>
                  </div>
                </div>
                {isIntervalOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5">
                  <p className="text-xs text-gray-500 mb-3">
                    If drowsiness happens again soon after the first alert, how long should the app wait before alerting again?
                  </p>
                  <Select
                    value={alertSettings.repeatInterval}
                    onValueChange={(value) =>
                      onAlertSettingsChange({ ...alertSettings, repeatInterval: value })
                    }
                  >
                    <SelectTrigger className="bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/30 rounded-xl h-12 text-white dark:text-white light:text-gray-900">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1f2e] dark:bg-[#1a1f2e] light:bg-white border-[#00AEEF]/30">
                      <SelectItem value="10">Every 10 seconds</SelectItem>
                      <SelectItem value="20">Every 20 seconds</SelectItem>
                      <SelectItem value="30">Every 30 seconds</SelectItem>
                      <SelectItem value="60">Every 1 minute</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Emergency Notification Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 light:border-[#00AEEF]/30 shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
            <Collapsible open={isEmergencyOpen} onOpenChange={setIsEmergencyOpen}>
              <CollapsibleTrigger className="w-full p-5 flex items-center justify-between hover:bg-[#00AEEF]/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                    <Phone className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="text-left">
                    <h2 className="text-white dark:text-white light:text-gray-900">Emergency Notification</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
                      Alert contacts if alerts are ignored
                    </p>
                  </div>
                </div>
                {isEmergencyOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#00AEEF]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#00AEEF]" />
                )}
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="px-5 pb-5 space-y-4">
                  {/* Emergency Toggle */}
                  <div className="flex items-center justify-between bg-[#0f1419]/50 dark:bg-[#0f1419]/50 light:bg-gray-50 p-4 rounded-xl border border-[#00AEEF]/10">
                    <div>
                      <Label className="text-white dark:text-white light:text-gray-900">Enable Emergency Alerts</Label>
                      <p className="text-xs text-gray-500 mt-1">
                        Send SMS/call if multiple alerts are ignored
                      </p>
                    </div>
                    <Switch
                      checked={alertSettings.emergencyNotification}
                      onCheckedChange={(checked) =>
                        onAlertSettingsChange({ ...alertSettings, emergencyNotification: checked })
                      }
                    />
                  </div>

                  {alertSettings.emergencyNotification && (
                    <>
                      <Separator className="bg-[#00AEEF]/10" />

                      {/* Emergency Contacts List */}
                      <div>
                        <h3 className="text-sm text-white dark:text-white light:text-gray-900 mb-3">
                          Emergency Contacts ({alertSettings.emergencyContacts.length}/5)
                        </h3>
                        
                        {alertSettings.emergencyContacts.length === 0 ? (
                          <div className="text-center py-6 text-gray-500 text-sm">
                            No emergency contacts added yet
                          </div>
                        ) : (
                          <div className="space-y-2 mb-3">
                            {alertSettings.emergencyContacts.map((contact) => (
                              <div
                                key={contact.id}
                                className="flex items-center justify-between bg-[#0f1419]/50 dark:bg-[#0f1419]/50 light:bg-gray-50 p-3 rounded-xl border border-[#00AEEF]/10"
                              >
                                <div className="flex-1">
                                  <div className="text-sm text-white dark:text-white light:text-gray-900">{contact.name}</div>
                                  <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">{contact.phone}</div>
                                  <div className="text-xs text-[#00AEEF] capitalize">{contact.relationship}</div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveContact(contact.id)}
                                  className="hover:bg-red-500/20 text-red-400"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Add Contact Button */}
                        {!showAddContact && alertSettings.emergencyContacts.length < 5 && (
                          <Button
                            onClick={() => setShowAddContact(true)}
                            variant="outline"
                            className="w-full bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 rounded-xl h-10 text-[#00AEEF]"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Emergency Contact
                          </Button>
                        )}

                        {/* Add Contact Form */}
                        {showAddContact && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-[#0f1419]/50 dark:bg-[#0f1419]/50 light:bg-gray-50 p-4 rounded-xl border border-[#00AEEF]/20 space-y-3"
                          >
                            <div>
                              <Label htmlFor="contactName" className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">
                                Name
                              </Label>
                              <Input
                                id="contactName"
                                placeholder="Contact name"
                                value={newContact.name}
                                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                                className="h-10 bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/20 text-white dark:text-white light:text-gray-900"
                              />
                            </div>
                            <div>
                              <Label htmlFor="contactPhone" className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">
                                Phone Number
                              </Label>
                              <Input
                                id="contactPhone"
                                type="tel"
                                placeholder="+91 XXXXX XXXXX"
                                value={newContact.phone}
                                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                                className="h-10 bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/20 text-white dark:text-white light:text-gray-900"
                              />
                            </div>
                            <div>
                              <Label htmlFor="contactRelationship" className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">
                                Relationship
                              </Label>
                              <Select
                                value={newContact.relationship}
                                onValueChange={(value) => setNewContact({ ...newContact, relationship: value })}
                              >
                                <SelectTrigger className="h-10 bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/20 text-white dark:text-white light:text-gray-900">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1f2e] dark:bg-[#1a1f2e] light:bg-white border-[#00AEEF]/30">
                                  <SelectItem value="family">Family</SelectItem>
                                  <SelectItem value="friend">Friend</SelectItem>
                                  <SelectItem value="emergency">Emergency Service</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={handleAddContact}
                                className="flex-1 h-9 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-xl text-sm"
                              >
                                Add Contact
                              </Button>
                              <Button
                                onClick={() => {
                                  setShowAddContact(false);
                                  setNewContact({ name: '', phone: '', relationship: 'family' });
                                }}
                                variant="outline"
                                className="flex-1 h-9 bg-[#1a1f2e] dark:bg-[#1a1f2e] light:bg-white border-[#00AEEF]/20 rounded-xl text-sm text-white dark:text-white light:text-gray-900"
                              >
                                Cancel
                              </Button>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            onClick={() => {
              toast.success('Alert settings saved successfully!');
              onNavigate('settings');
            }}
            className="w-full h-12 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-2xl shadow-[0_4px_20px_rgba(0,174,239,0.4)]"
          >
            Save Alert Settings
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
