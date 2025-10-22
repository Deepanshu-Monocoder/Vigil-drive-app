import { useState, useRef } from 'react';
import HomeScreen from './components/HomeScreen';
import DeviceConnectionScreen from './components/DeviceConnectionScreen';
import SettingsScreen from './components/SettingsScreen';
import AlertSettingsScreen from './components/AlertSettingsScreen';
import HistoryScreen from './components/HistoryScreen';
import ProfileScreen from './components/ProfileScreen';
import DrivingModeScreen from './components/DrivingModeScreen';
import AlertModal from './components/AlertModal';
import LoginScreen from './components/LoginScreen';
import SetupDialog from './components/SetupDialog';
import BottomNav from './components/BottomNav';
import { ThemeProvider, useTheme } from './components/ThemeContext';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner@2.0.3';
import drowsinessDetection from './services/drowsinessDetection';

export type Screen = 'home' | 'connection' | 'settings' | 'history' | 'profile' | 'alertSettings';

function AppContent() {
  const { theme, setTheme } = useTheme();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [isDetectionActive, setIsDetectionActive] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [isDrivingMode, setIsDrivingMode] = useState(false);
  const [connectedCamera, setConnectedCamera] = useState<string | null>(null);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [shouldAutoConnect, setShouldAutoConnect] = useState(false);
  
  // Shared camera stream reference
  const cameraStreamRef = useRef<MediaStream | null>(null);
  
  const [userProfile, setUserProfile] = useState({
    name: 'Guest User',
    email: 'guest@vigildrive.com',
    phone: '',
    emergencyContact: '',
    joinedDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    totalDrives: 0,
    totalAlerts: 0,
    driverType: 'Commuter',
    vehicleType: 'Car',
    alertMode: 'sound',
    region: 'en-IN',
    autoStart: false
  });
  const [settings, setSettings] = useState({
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
    distractionAlertType: 'voice' as 'voice' | 'sound' | 'vibration' | 'all',
    distractionAlertVolume: 0.8
  });
  const [alertSettings, setAlertSettings] = useState<{
    alertTypes: {
      soundAlarm: boolean;
      voiceAlert: boolean;
      vibration: boolean;
      flashScreen: boolean;
    };
    alertVolume: number;
    repeatInterval: string;
    emergencyNotification: boolean;
    emergencyContacts: Array<{
      id: string;
      name: string;
      phone: string;
      relationship: string;
    }>;
  }>({
    alertTypes: {
      soundAlarm: true,
      voiceAlert: false,
      vibration: true,
      flashScreen: false
    },
    alertVolume: 80,
    repeatInterval: '30',
    emergencyNotification: false,
    emergencyContacts: []
  });

  const handleLogin = (isNewUser: boolean, email: string) => {
    setIsAuthenticated(true);
    setIsGuestMode(false);
    setUserProfile({
      ...userProfile,
      email: email,
      name: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1)
    });
    if (isNewUser) {
      setShowSetup(true);
    }
  };

  const handleGuest = () => {
    setIsAuthenticated(true);
    setIsGuestMode(true);
    setShowSetup(false);
    setUserProfile({
      ...userProfile,
      name: 'Guest User',
      email: 'guest@vigildrive.com',
      phone: '',
      emergencyContact: ''
    });
  };

  const handleSetupComplete = (setupData: any) => {
    setUserProfile({
      ...userProfile,
      emergencyContact: setupData.emergencyContact,
      driverType: setupData.driverType.charAt(0).toUpperCase() + setupData.driverType.slice(1),
      vehicleType: setupData.vehicleType.charAt(0).toUpperCase() + setupData.vehicleType.slice(1),
      alertMode: setupData.alertMode,
      region: setupData.region,
      autoStart: setupData.autoStart,
      phone: setupData.phone || ''
    });
    setShowSetup(false);
  };

  const handleSetupSkip = () => {
    setShowSetup(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsDetectionActive(false);
    setIsDrivingMode(false);
    setCurrentScreen('home');
  };

  const handleSOS = () => {
    toast.error('🚨 SOS Alert Sent!', {
      description: 'Emergency contact has been notified',
      duration: 5000
    });
  };

  const handleEnterDrivingMode = () => {
    if (isDetectionActive) {
      setIsDrivingMode(true);
    } else {
      toast.error('Please start detection first');
    }
  };

  const handleExitDrivingMode = () => {
    setIsDrivingMode(false);
  };

  // Simulate drowsiness detection
  const handleStartDetection = () => {
    setIsDetectionActive(true);
    // Simulate alert after 10 seconds for demo
    setTimeout(() => {
      if (isDetectionActive) {
        setShowAlert(true);
      }
    }, 10000);
  };

  const handleStopDetection = () => {
    setIsDetectionActive(false);
  };

  const handleAlertDismiss = () => {
    setShowAlert(false);
    // Stop the continuous alarm
    drowsinessDetection.stopDrowsinessAlarm();
  };

  const handleNavigate = (screen: Screen, options?: { autoConnect?: boolean }) => {
    setCurrentScreen(screen);
    
    // Set auto-connect flag if navigating to connection screen
    if (screen === 'connection') {
      setShouldAutoConnect(options?.autoConnect || false);
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return (
          <HomeScreen
            isDetectionActive={isDetectionActive}
            onStartDetection={handleStartDetection}
            onStopDetection={handleStopDetection}
            connectedCamera={connectedCamera}
            onNavigate={handleNavigate}
            onSOS={handleSOS}
            onEnterDrivingMode={handleEnterDrivingMode}
            showAlert={showAlert}
            onStopAlarm={handleAlertDismiss}
            cameraStreamRef={cameraStreamRef}
            settings={settings}
          />
        );
      case 'connection':
        return (
          <DeviceConnectionScreen
            connectedCamera={connectedCamera}
            onCameraConnect={setConnectedCamera}
            onNavigate={(screen) => handleNavigate(screen)}
            autoConnect={shouldAutoConnect}
            cameraStreamRef={cameraStreamRef}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            onSettingsChange={setSettings}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            theme={theme}
            onThemeChange={setTheme}
          />
        );
      case 'history':
        return (
          <HistoryScreen onNavigate={handleNavigate} />
        );
      case 'profile':
        return (
          <ProfileScreen
            onNavigate={handleNavigate}
            onEditProfile={() => setShowSetup(true)}
            userProfile={userProfile}
            isGuestMode={isGuestMode}
            emergencyContacts={alertSettings.emergencyContacts}
            onUpdateEmergencyContacts={(contacts) => setAlertSettings({ ...alertSettings, emergencyContacts: contacts })}
          />
        );
      case 'alertSettings':
        return (
          <AlertSettingsScreen
            onNavigate={handleNavigate}
            alertSettings={alertSettings}
            onAlertSettingsChange={setAlertSettings}
          />
        );
      default:
        return null;
    }
  };

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} onGuest={handleGuest} />
        <Toaster theme={theme} position="top-center" />
      </>
    );
  }

  // Show driving mode if active
  if (isDrivingMode) {
    return (
      <>
        <DrivingModeScreen
          isDetectionActive={isDetectionActive}
          onStop={handleExitDrivingMode}
          onSOS={handleSOS}
        />
        {showAlert && (
          <AlertModal
            onDismiss={handleAlertDismiss}
            onSnooze={() => {
              setShowAlert(false);
              setTimeout(() => setShowAlert(true), 30000);
            }}
            flashScreen={alertSettings.alertTypes.flashScreen}
          />
        )}
        <Toaster theme={theme} position="top-center" />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-gray-50 light:via-white light:to-gray-50 text-white dark:text-white light:text-gray-900 transition-colors duration-300">
      <div className="transition-opacity duration-300">
        {renderScreen()}
      </div>
      {showAlert && (
        <AlertModal
          onDismiss={handleAlertDismiss}
          onSnooze={() => {
            setShowAlert(false);
            setTimeout(() => setShowAlert(true), 30000);
          }}
          flashScreen={alertSettings.alertTypes.flashScreen}
        />
      )}
      {showSetup && (
        <SetupDialog
          onComplete={handleSetupComplete}
          onSkip={handleSetupSkip}
          theme={theme}
          onThemeChange={setTheme}
          isGuestMode={isGuestMode}
          currentProfile={userProfile}
        />
      )}
      {currentScreen !== 'alertSettings' && (
        <BottomNav currentScreen={currentScreen} onNavigate={(screen) => handleNavigate(screen)} />
      )}
      <Toaster theme={theme} position="top-center" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
