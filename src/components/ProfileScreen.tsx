import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, User, Mail, Calendar, Phone, Shield, Edit2, TrendingUp, Plus, Trash2, X } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import type { Screen } from '../App';

interface ProfileScreenProps {
  onNavigate: (screen: Screen) => void;
  onEditProfile: () => void;
  userProfile: {
    name: string;
    email: string;
    phone: string;
    emergencyContact: string;
    joinedDate: string;
    totalDrives: number;
    totalAlerts: number;
    driverType: string;
    vehicleType: string;
  };
  isGuestMode: boolean;
  emergencyContacts?: Array<{
    id: string;
    name: string;
    phone: string;
    relationship: string;
  }>;
  onUpdateEmergencyContacts?: (contacts: Array<{
    id: string;
    name: string;
    phone: string;
    relationship: string;
  }>) => void;
}

export default function ProfileScreen({ 
  onNavigate, 
  onEditProfile, 
  userProfile, 
  isGuestMode,
  emergencyContacts = [],
  onUpdateEmergencyContacts
}: ProfileScreenProps) {
  const [showAddContactDialog, setShowAddContactDialog] = useState(false);
  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    relationship: ''
  });

  // Format phone number to Indian format if it exists
  const formatIndianPhone = (phone: string) => {
    if (!phone) return 'Not set';
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, '');
    // If it starts with 91, format as +91 XXXXX XXXXX
    if (digits.startsWith('91') && digits.length === 12) {
      return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }
    // If it's a 10-digit number, add +91
    if (digits.length === 10) {
      return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    }
    // Return as is if doesn't match expected format
    return phone;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const handleAddContact = () => {
    if (!newContact.name || !newContact.phone) return;
    
    const contact = {
      id: Date.now().toString(),
      name: newContact.name,
      phone: newContact.phone,
      relationship: newContact.relationship || 'Other'
    };

    if (onUpdateEmergencyContacts) {
      onUpdateEmergencyContacts([...emergencyContacts, contact]);
    }

    setNewContact({ name: '', phone: '', relationship: '' });
    setShowAddContactDialog(false);
  };

  const handleDeleteContact = (id: string) => {
    if (onUpdateEmergencyContacts) {
      onUpdateEmergencyContacts(emergencyContacts.filter(c => c.id !== id));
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
        <h1 className="text-xl text-white dark:text-white light:text-gray-900">Profile</h1>
        <div className="w-10" />
      </div>

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/30 p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <Avatar className="w-20 h-20 border-2 border-[#00AEEF] shadow-[0_0_20px_rgba(0,174,239,0.4)]">
              <AvatarFallback className="bg-gradient-to-br from-[#00AEEF] to-[#0066FF] text-white text-xl">
                {getInitials(userProfile.name)}
              </AvatarFallback>
            </Avatar>

            {/* User Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl text-white dark:text-white light:text-gray-900">
                  {userProfile.name}
                </h2>
                {isGuestMode && (
                  <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30 text-xs">
                    Guest
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-2">
                <Mail className="w-4 h-4" />
                <span>{userProfile.email}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>Joined {userProfile.joinedDate}</span>
              </div>
            </div>

            {/* Edit Button */}
            <Button
              onClick={onEditProfile}
              size="icon"
              className="bg-[#00AEEF]/20 hover:bg-[#00AEEF]/30 border border-[#00AEEF]/50 rounded-xl"
            >
              <Edit2 className="w-4 h-4 text-[#00AEEF]" />
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 p-5 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-[#00AEEF]/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-[#00AEEF]" />
              </div>
            </div>
            <div className="text-3xl mb-1 text-[#00AEEF]">{userProfile.totalDrives}</div>
            <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Total Drives</div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 p-5 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-yellow-500" />
              </div>
            </div>
            <div className="text-3xl mb-1 text-yellow-500">{userProfile.totalAlerts}</div>
            <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Total Alerts</div>
          </Card>
        </motion.div>
      </div>

      {/* Profile Details */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 p-5 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
          <h3 className="mb-4 text-[#00AEEF]">Profile Details</h3>

          <div className="space-y-4">
            {/* Phone */}
            {!isGuestMode && (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-gray-400 dark:text-gray-400 light:text-gray-600" />
                    <div>
                      <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Phone Number</div>
                      <div className="text-white dark:text-white light:text-gray-900">{formatIndianPhone(userProfile.phone)}</div>
                    </div>
                  </div>
                </div>

                <Separator className="bg-[#00AEEF]/10" />
              </>
            )}

            {/* Emergency Contacts */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-[#00AEEF]" />
                  <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Emergency Contacts</div>
                </div>
                <Button
                  onClick={() => setShowAddContactDialog(true)}
                  size="sm"
                  className="h-8 bg-[#00AEEF]/20 hover:bg-[#00AEEF]/30 border border-[#00AEEF]/50 text-[#00AEEF] rounded-lg"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              {emergencyContacts.length > 0 ? (
                <div className="space-y-2">
                  {emergencyContacts.map((contact) => (
                    <div 
                      key={contact.id}
                      className="flex items-center justify-between bg-[#0f1419] dark:bg-[#0f1419] light:bg-gray-50 p-3 rounded-xl border border-[#00AEEF]/10"
                    >
                      <div className="flex-1">
                        <div className="text-white dark:text-white light:text-gray-900 text-sm">
                          {contact.name}
                        </div>
                        <div className="text-gray-400 dark:text-gray-400 light:text-gray-600 text-xs">
                          {formatIndianPhone(contact.phone)}
                        </div>
                        <Badge className="bg-[#00AEEF]/20 text-[#00AEEF] border-[#00AEEF]/30 text-xs mt-1">
                          {contact.relationship}
                        </Badge>
                      </div>
                      <Button
                        onClick={() => handleDeleteContact(contact.id)}
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-500 dark:text-gray-500 light:text-gray-400 text-sm text-center py-3">
                  No emergency contacts added
                </div>
              )}
            </div>

            <Separator className="bg-[#00AEEF]/10" />

            {/* Driver Type */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-gray-400 dark:text-gray-400 light:text-gray-600" />
                <div>
                  <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Driver Type</div>
                  <Badge className="bg-[#00AEEF]/20 text-[#00AEEF] border-[#00AEEF]/30 mt-1">
                    {userProfile.driverType}
                  </Badge>
                </div>
              </div>
            </div>

            <Separator className="bg-[#00AEEF]/10" />

            {/* Vehicle Type */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 text-gray-400 dark:text-gray-400 light:text-gray-600">🚗</div>
                <div>
                  <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Vehicle Type</div>
                  <Badge className="bg-[#00AEEF]/20 text-[#00AEEF] border-[#00AEEF]/30 mt-1">
                    {userProfile.vehicleType}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Edit Profile Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6"
      >
        <Button
          onClick={onEditProfile}
          className="w-full h-12 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-2xl shadow-[0_4px_20px_rgba(0,174,239,0.4)]"
        >
          <Edit2 className="w-5 h-5 mr-2" />
          Edit Safety Profile
        </Button>
      </motion.div>

      {/* Add Emergency Contact Dialog */}
      <Dialog open={showAddContactDialog} onOpenChange={setShowAddContactDialog}>
        <DialogContent className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/30 text-white dark:text-white light:text-gray-900">
          <DialogHeader>
            <DialogTitle className="text-[#00AEEF] flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Add Emergency Contact
            </DialogTitle>
            <DialogDescription className="text-gray-400 dark:text-gray-400 light:text-gray-600">
              Add a contact who will be notified in case of emergencies
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="contact-name" className="text-gray-300 dark:text-gray-300 light:text-gray-700">
                Name *
              </Label>
              <Input
                id="contact-name"
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                placeholder="Enter contact name"
                className="bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/30 text-white dark:text-white light:text-gray-900 mt-2"
              />
            </div>

            <div>
              <Label htmlFor="contact-phone" className="text-gray-300 dark:text-gray-300 light:text-gray-700">
                Phone Number *
              </Label>
              <Input
                id="contact-phone"
                type="tel"
                value={newContact.phone}
                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                placeholder="+91 XXXXX XXXXX"
                className="bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/30 text-white dark:text-white light:text-gray-900 mt-2"
              />
            </div>

            <div>
              <Label htmlFor="contact-relationship" className="text-gray-300 dark:text-gray-300 light:text-gray-700">
                Relationship
              </Label>
              <Input
                id="contact-relationship"
                value={newContact.relationship}
                onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
                placeholder="e.g., Family, Friend, Colleague"
                className="bg-[#0f1419] dark:bg-[#0f1419] light:bg-white border-[#00AEEF]/30 text-white dark:text-white light:text-gray-900 mt-2"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddContactDialog(false);
                setNewContact({ name: '', phone: '', relationship: '' });
              }}
              className="bg-transparent border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddContact}
              disabled={!newContact.name || !newContact.phone}
              className="bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Contact
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
