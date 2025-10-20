import { useState, useRef, useEffect, MutableRefObject } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, 
  Camera, 
  Video, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Info,
  Bluetooth,
  Usb,
  Wifi,
  ChevronDown,
  ChevronUp,
  PlayCircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import type { Screen } from '../App';

// Resolution/Frame Size Options
const FRAME_SIZE_OPTIONS = [
  { value: '640x480', label: '640 × 480 (VGA)', width: 640, height: 480 },
  { value: '800x600', label: '800 × 600 (SVGA)', width: 800, height: 600 },
  { value: '1280x720', label: '1280 × 720 (HD)', width: 1280, height: 720 },
  { value: '1920x1080', label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
  { value: '2560x1440', label: '2560 × 1440 (2K)', width: 2560, height: 1440 },
  { value: '3840x2160', label: '3840 × 2160 (4K)', width: 3840, height: 2160 }
] as const;

type FrameSizeValue = typeof FRAME_SIZE_OPTIONS[number]['value'];
const FRAME_SIZE_STORAGE_KEY = 'vigildrive_camera_frame_size';

interface DeviceConnectionScreenProps {
  connectedCamera: string | null;
  onCameraConnect: (camera: string | null) => void;
  onNavigate: (screen: Screen) => void;
  autoConnect?: boolean;
  cameraStreamRef: MutableRefObject<MediaStream | null>;
}

export default function DeviceConnectionScreen({
  connectedCamera,
  onCameraConnect,
  onNavigate,
  autoConnect = false,
  cameraStreamRef
}: DeviceConnectionScreenProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Ready to connect');
  const [cameraPreview, setCameraPreview] = useState(!!connectedCamera);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'pass' | 'fail' | null>(null);
  
  // Frame Size state
  const [selectedFrameSize, setSelectedFrameSize] = useState<FrameSizeValue>('1280x720');
  const [frameSizeAlert, setFrameSizeAlert] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  // Use shared stream ref from parent instead of local ref
  const streamRef = cameraStreamRef;

  // Load saved frame size preference
  useEffect(() => {
    const savedFrameSize = sessionStorage.getItem(FRAME_SIZE_STORAGE_KEY);
    if (savedFrameSize && FRAME_SIZE_OPTIONS.some(opt => opt.value === savedFrameSize)) {
      setSelectedFrameSize(savedFrameSize as FrameSizeValue);
    }
  }, []);

  // Helper: Get frame size option by value
  const getFrameSizeOption = (value: FrameSizeValue) => {
    return FRAME_SIZE_OPTIONS.find(opt => opt.value === value) || FRAME_SIZE_OPTIONS[2]; // Default to HD
  };

  // Helper: Build constraints with selected frame size
  const buildConstraintsWithFrameSize = (frameSize: FrameSizeValue): MediaStreamConstraints => {
    const option = getFrameSizeOption(frameSize);
    const deviceType = getDeviceType();
    
    return {
      video: {
        width: { ideal: option.width },
        height: { ideal: option.height },
        facingMode: deviceType === 'mobile' ? { ideal: 'environment' } : 'user'
      },
      audio: false
    };
  };

  // Helper: Verify if frame size is supported
  const verifyFrameSizeSupport = (stream: MediaStream, targetFrameSize: FrameSizeValue): boolean => {
    const track = stream.getVideoTracks()[0];
    if (!track) return false;
    
    const settings = track.getSettings();
    const option = getFrameSizeOption(targetFrameSize);
    const tolerance = 0.1; // 10% tolerance
    
    const actualWidth = settings.width || 0;
    const actualHeight = settings.height || 0;
    
    const widthMatch = Math.abs(actualWidth - option.width) / option.width <= tolerance;
    const heightMatch = Math.abs(actualHeight - option.height) / option.height <= tolerance;
    
    console.log(`📐 Frame size verification:`, {
      requested: `${option.width}×${option.height}`,
      actual: `${actualWidth}×${actualHeight}`,
      widthMatch,
      heightMatch,
      supported: widthMatch && heightMatch
    });
    
    return widthMatch && heightMatch;
  };

  // Helper to robustly attach a MediaStream to the video element. Polls until
  // the video element is available, then sets srcObject and attempts to play.
  const ensureAttachStream = (stream: MediaStream | null) => {
    if (!stream) return;
    const tryAttach = () => {
      if (videoRef.current) {
        try {
          console.log('ensureAttachStream: assigning srcObject to video', videoRef.current, stream);
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((err: any) => console.log('ensureAttachStream play error:', err));
          return true;
        } catch (err) {
          console.warn('ensureAttachStream failed to assign:', err);
        }
      }
      return false;
    };

    if (!tryAttach()) {
      let attempts = 0;
      const id = setInterval(() => {
        attempts += 1;
        if (tryAttach() || attempts > 15) {
          clearInterval(id);
          if (attempts > 15) console.warn('ensureAttachStream: giving up after attempts');
        }
      }, 100);
    }
  };

  // Detect device type
  const getDeviceType = () => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /iphone|ipad|ipod|android|webos|blackberry|windows phone/i.test(userAgent);
    const isTablet = /ipad|android(?!.*mobile)/i.test(userAgent);
    
    if (isMobile && !isTablet) return 'mobile';
    if (isTablet) return 'tablet';
    return 'desktop';
  };

  const handleConnectCamera = async () => {
    // Prevent multiple simultaneous connection attempts
    if (isConnecting) {
      console.log('Connection already in progress, skipping...');
      return;
    }
    
    console.log('✓ Starting camera connection with frame size:', selectedFrameSize);
    setIsConnecting(true);
    setError(null);
    setShowErrorPopup(false);
    setFrameSizeAlert(null);
    setStatusMessage('Requesting camera permission...');
    
    // Add timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      if (isConnecting) {
        console.warn('Camera connection timeout - taking too long');
        setStatusMessage('Taking longer than expected... Check your browser for a permission dialog');
      }
    }, 5000);
    
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        clearTimeout(timeoutId);
        throw new Error('Camera access is not supported in this browser');
      }

      console.log('Requesting camera access with frame size:', selectedFrameSize);
      
      // Use selected frame size constraints
      const constraints = buildConstraintsWithFrameSize(selectedFrameSize);
      console.log('✓ Built constraints:', constraints);
      
      setStatusMessage('Waiting for permission... Check your browser for a camera permission prompt');
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      clearTimeout(timeoutId);
      console.log('✓ Camera stream obtained successfully:', stream);
      
      // Store the stream and verify frame size support
      streamRef.current = stream;
      
      // Verify frame size support
      const supported = verifyFrameSizeSupport(stream, selectedFrameSize);
      if (!supported) {
        const option = getFrameSizeOption(selectedFrameSize);
        const track = stream.getVideoTracks()[0];
        const settings = track.getSettings();
        setFrameSizeAlert(
          `Your camera doesn't fully support ${option.label}. Using ${settings.width}×${settings.height} instead.`
        );
      } else {
        setFrameSizeAlert(null);
      }
      
      // Save the successfully applied frame size to session storage
      sessionStorage.setItem(FRAME_SIZE_STORAGE_KEY, selectedFrameSize);
      
      const deviceType = getDeviceType();
      const cameraName = deviceType === 'mobile' ? 'Front Camera' : 'Integrated Webcam';
      
      console.log('✓ Setting camera connected:', cameraName);
      onCameraConnect(cameraName);
      setCameraPreview(true);
      setIsConnecting(false);
      setStatusMessage('Camera connected successfully.');
      
      // Try to attach the stream robustly to the video element.
      console.log('✓ Attaching stream to video element...');
      ensureAttachStream(streamRef.current);
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.error('✗ Error accessing camera:', err);
      console.error('Error details:', { name: err.name, message: err.message, stack: err.stack });
      setIsConnecting(false);
      setCameraPreview(false);
      
      let errorMessage = '';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMessage = 'Camera permission denied. Please allow camera access in your browser settings.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMessage = 'No camera found on this device.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        errorMessage = 'Camera is already in use by another application.';
      } else {
        errorMessage = err.message || 'Unable to access camera.';
      }
      
      setError(errorMessage);
      setShowErrorPopup(true);
      setStatusMessage('Connection failed.');
    }
  };

  // Handle frame size change (must restart stream if already connected)
  const handleFrameSizeChange = async (newFrameSize: FrameSizeValue) => {
    setSelectedFrameSize(newFrameSize);
    setFrameSizeAlert(null);
    
    // If camera is already connected, restart with new frame size
    if (cameraPreview && streamRef.current) {
      console.log('📐 Frame size changed, restarting stream with:', newFrameSize);
      
      // Stop current stream
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      
      // Reconnect with new frame size
      await handleConnectCamera();
    } else {
      // Just save preference for next connection
      sessionStorage.setItem(FRAME_SIZE_STORAGE_KEY, newFrameSize);
    }
  };

  const handleTestCamera = () => {
    if (!videoRef.current || !streamRef.current) {
      setTestResult({
        success: false,
        message: 'No camera connected',
        details: 'Please connect a camera before testing.'
      });
      setTimeout(() => setTestResult(null), 3000);
      return;
    }

    setIsTesting(true);
    setStatusMessage('Testing camera feed...');
    
    // Check if video is actually playing
    const video = videoRef.current;
    const stream = streamRef.current;
    
    setTimeout(() => {
      // Check if video has dimensions and is receiving data
      if (video.videoWidth > 0 && video.videoHeight > 0 && stream.active) {
        const tracks = stream.getVideoTracks();
        const trackInfo = tracks[0];
        
        console.log('Camera test results:', {
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          streamActive: stream.active,
          trackEnabled: trackInfo?.enabled,
          trackReadyState: trackInfo?.readyState,
          trackLabel: trackInfo?.label
        });
        
        setTestResult({
          success: true,
          message: 'Camera test successful!',
          details: `Resolution: ${video.videoWidth}x${video.videoHeight} | ${trackInfo?.label || 'Camera'}`
        });
        setStatusMessage(`✓ Camera working! ${video.videoWidth}x${video.videoHeight}`);
        
        // Flash the video border to show it's working
        if (video.parentElement) {
          video.parentElement.style.border = '3px solid #00AEEF';
          video.parentElement.style.transition = 'border 0.3s';
          setTimeout(() => {
            if (video.parentElement) {
              video.parentElement.style.border = '';
            }
          }, 1000);
        }
      } else {
        setTestResult({
          success: false,
          message: 'Camera feed issue detected',
          details: 'The camera may not be working properly. Try reconnecting.'
        });
        setStatusMessage('⚠ Camera feed may not be working properly');
        console.warn('Camera test failed:', {
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          streamActive: stream.active
        });
      }
      
      setIsTesting(false);
      
      // Auto-hide test result after 4 seconds
      setTimeout(() => setTestResult(null), 4000);
    }, 1500);
  };

  const handleDisconnect = () => {
    // Immediate visual feedback
    setCameraPreview(false);
    setStatusMessage('Disconnecting camera...');
    
    // Clean up camera resources
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    // Update app state
    onCameraConnect(null);
    setError(null);
    setShowErrorPopup(false);
    
    // Update status message after a brief moment
    setTimeout(() => {
      setStatusMessage('Camera disconnected. Ready to reconnect.');
    }, 100);
  };

  const handleRetry = () => {
    setShowErrorPopup(false);
    setError(null);
    handleConnectCamera();
  };

  const handleManualSelect = () => {
    setShowErrorPopup(false);
    setIsOptionsOpen(true);
    setStatusMessage('Please select a connection option below.');
  };

  // Initialize camera ONLY on mount if already connected
  useEffect(() => {
    const initCamera = async () => {
      if (connectedCamera && !streamRef.current) {
        try {
          setCameraPreview(true);
          setStatusMessage('Initializing camera feed...');
          
          const constraints = {
            video: {
              facingMode: 'user',
              width: { ideal: 640 },
              height: { ideal: 480 }
            },
            audio: false
          };

          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          streamRef.current = stream;
          
          // Wait for video element to be available
          setTimeout(() => {
            if (videoRef.current && streamRef.current) {
              videoRef.current.srcObject = streamRef.current;
              videoRef.current.play().catch(err => console.log('Play error:', err));
            }
          }, 100);
          
          setStatusMessage('Camera connected successfully.');
        } catch (err) {
          console.error('Error initializing camera:', err);
          setCameraPreview(false);
          setStatusMessage('Camera initialization failed.');
        }
      }
    };

    initCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  // Auto-connect when autoConnect is true and no camera is connected
  useEffect(() => {
    if (autoConnect && !connectedCamera && !isConnecting && !streamRef.current) {
      // Reduced delay for faster connection
      const timer = setTimeout(() => {
        void handleConnectCamera();
      }, 200);
      
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConnect, connectedCamera, isConnecting]);

  // Ensure video element gets the stream when both are ready
  useEffect(() => {
    if (cameraPreview && streamRef.current) {
      // Use the same robust attach helper to avoid race conditions.
      ensureAttachStream(streamRef.current);
    }
  }, [cameraPreview]);

  // NOTE: Do NOT stop the shared stream on unmount here. The stream is owned
  // by the shared ref passed from App and should only be stopped explicitly
  // by the user's Disconnect action. Removing the unconditional cleanup avoids
  // the stream being stopped when navigating between screens.

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-gray-50 light:via-white light:to-gray-50 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-gradient-to-b from-[#0B0B0F] to-[#0B0B0F]/95 dark:from-[#0B0B0F] dark:to-[#0B0B0F]/95 light:from-white light:to-white/95 backdrop-blur-sm px-6 py-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNavigate('home')}
            className="hover:bg-[#00AEEF]/10 rounded-xl"
          >
            <ChevronLeft className="w-6 h-6 text-[#00AEEF]" />
          </Button>
          <h1 className="text-xl text-white dark:text-white light:text-gray-900">Connect Camera</h1>
          <Button
            variant="ghost"
            size="icon"
            className="hover:bg-[#00AEEF]/10 rounded-xl"
          >
            <Info className="w-5 h-5 text-gray-400 hover:text-[#00AEEF] transition-colors" />
          </Button>
        </div>
      </div>

      {/* Error Popup */}
      <AnimatePresence>
        {showErrorPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowErrorPopup(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm"
            >
              <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-red-500/30 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 border-2 border-red-500/50 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-red-500" />
                  </div>
                  
                  <h3 className="text-lg text-white mb-2">No Camera Detected</h3>
                  <p className="text-sm text-gray-400 mb-6">
                    {error || 'Please select another connection option below.'}
                  </p>

                  <div className="space-y-2">
                    <Button
                      onClick={handleRetry}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] shadow-[0_4px_16px_rgba(0,174,239,0.3)]"
                    >
                      <RefreshCw className="w-5 h-5 mr-2" />
                      Retry
                    </Button>
                    <Button
                      onClick={handleManualSelect}
                      variant="outline"
                      className="w-full h-12 rounded-xl bg-[#1a1f2e] border-[#00AEEF]/30 hover:bg-[#00AEEF]/10"
                    >
                      Choose Manually
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Test Result Notification */}
      <AnimatePresence>
        {testResult && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-6"
          >
            <Card className={`${
              testResult.success 
                ? 'bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-green-500/50' 
                : 'bg-gradient-to-r from-orange-500/20 to-red-500/20 border-orange-500/50'
            } backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.4)] p-4`}>
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-full ${
                  testResult.success ? 'bg-green-500/30' : 'bg-orange-500/30'
                } flex items-center justify-center flex-shrink-0`}>
                  {testResult.success ? (
                    <CheckCircle2 className="w-6 h-6 text-green-400" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-orange-400" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className={`font-semibold mb-1 ${
                    testResult.success ? 'text-green-300' : 'text-orange-300'
                  }`}>
                    {testResult.message}
                  </h4>
                  {testResult.details && (
                    <p className="text-sm text-gray-300">{testResult.details}</p>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="px-6 pt-4">
        {/* Primary Connect Section */}
        <AnimatePresence mode="wait">
          {!cameraPreview ? (
            <motion.div
              key="connect-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="mb-6"
            >
              <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                <div className="text-center">
                  {/* Camera Icon */}
                  <motion.div
                    animate={{ 
                      scale: isConnecting ? [1, 1.1, 1] : 1,
                    }}
                    transition={{ 
                      duration: 1.5,
                      repeat: isConnecting ? Infinity : 0,
                      ease: "easeInOut"
                    }}
                    className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-[#00AEEF]/20 to-[#0066FF]/20 border-2 border-[#00AEEF]/30 flex items-center justify-center shadow-[0_0_30px_rgba(0,174,239,0.3)]"
                  >
                    {isConnecting ? (
                      <RefreshCw className="w-12 h-12 text-[#00AEEF] animate-spin" />
                    ) : (
                      <Video className="w-12 h-12 text-[#00AEEF]" />
                    )}
                  </motion.div>

                  <h2 className="text-2xl text-white dark:text-white light:text-gray-900 mb-3">
                    {isConnecting ? 'Connecting to camera...' : 'Tap to Connect Camera'}
                  </h2>
                  
                  <p className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-6 max-w-sm mx-auto">
                    We'll automatically detect and connect to the best camera for your device
                  </p>

                  {/* Frame Size Selector */}
                  <div className="w-full max-w-xs mx-auto mb-6 space-y-2">
                    <label className="text-sm text-gray-300 dark:text-gray-300 light:text-gray-700 block mb-2">
                      Select Camera Frame Size
                    </label>
                    <Select
                      value={selectedFrameSize}
                      onValueChange={handleFrameSizeChange}
                    >
                      <SelectTrigger className="w-full h-12 rounded-xl bg-[#1a1f2e] border-[#00AEEF]/30 hover:border-[#00AEEF]/50 text-white focus:ring-[#00AEEF]/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                        {FRAME_SIZE_OPTIONS.map((option) => (
                          <SelectItem
                            key={option.value}
                            value={option.value}
                            className="text-white hover:bg-[#00AEEF]/20 focus:bg-[#00AEEF]/20 cursor-pointer"
                          >
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 dark:text-gray-500 light:text-gray-500 mt-1">
                      Select the desired frame size for your live camera view.
                    </p>
                  </div>

                  {/* Frame Size Alert */}
                  {frameSizeAlert && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="w-full max-w-xs mx-auto mb-4"
                    >
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-200">
                          {frameSizeAlert}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  <Button
                    onClick={handleConnectCamera}
                    disabled={isConnecting}
                  className="w-full max-w-xs h-14 rounded-2xl bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] shadow-[0_8px_24px_rgba(0,174,239,0.4)] border-2 border-[#00AEEF]/50 transition-all"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  <span className="text-lg">
                    {isConnecting ? 'Connecting...' : 'Connect Camera'}
                  </span>
                </Button>
              </div>
            </Card>
            </motion.div>
          ) : (
            <motion.div
              key="preview-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="mb-6"
            >
            <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/30 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
              {/* Live Preview Header */}
              <div className="p-4 border-b border-[#00AEEF]/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-pulse" />
                  <span className="text-sm text-white">Live Preview</span>
                </div>
                <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Connected
                </Badge>
              </div>

              {/* Video Preview */}
              <div className="relative aspect-video bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                
                {/* Camera Label */}
                <div className="absolute top-3 left-3">
                  <Badge className="bg-black/70 backdrop-blur-sm text-white border-[#00AEEF]/40 shadow-lg">
                    <Camera className="w-3 h-3 mr-1" />
                    {connectedCamera}
                  </Badge>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 space-y-3">
                {/* Frame Size Selector in Preview */}
                <div className="space-y-2">
                  <label className="text-sm text-gray-300 block">
                    Camera Frame Size
                  </label>
                  <Select
                    value={selectedFrameSize}
                    onValueChange={handleFrameSizeChange}
                  >
                    <SelectTrigger className="w-full h-11 rounded-xl bg-[#1a1f2e] border-[#00AEEF]/30 hover:border-[#00AEEF]/50 text-white focus:ring-[#00AEEF]/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1f2e] border-[#00AEEF]/30">
                      {FRAME_SIZE_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="text-white hover:bg-[#00AEEF]/20 focus:bg-[#00AEEF]/20 cursor-pointer"
                        >
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {frameSizeAlert && (
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-200">
                        {frameSizeAlert}
                      </p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleTestCamera}
                  disabled={isTesting}
                  variant="outline"
                  className="w-full h-12 rounded-xl bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 text-[#00AEEF] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-5 h-5 mr-2" />
                      Test Camera Feed
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleDisconnect}
                  variant="outline"
                  className="w-full h-12 rounded-xl bg-red-900/20 border-red-500/30 hover:bg-red-500/20 text-red-400 hover:text-red-300"
                >
                  <AlertCircle className="w-5 h-5 mr-2" />
                  Disconnect Camera
                </Button>
              </div>
            </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Other Connection Options */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Collapsible open={isOptionsOpen} onOpenChange={setIsOptionsOpen}>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                className="w-full mb-4 hover:bg-[#00AEEF]/10 rounded-xl h-12 justify-between px-4"
              >
                <span className="text-gray-300">Other Connection Options</span>
                {isOptionsOpen ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </Button>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-3">
              {/* Bluetooth Option */}
              <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 hover:border-[#00AEEF]/40 transition-all cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.2)]">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#00AEEF]/10 flex items-center justify-center flex-shrink-0">
                    <Bluetooth className="w-6 h-6 text-[#00AEEF]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white mb-1">Connect via Bluetooth</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Pair with an external Bluetooth-enabled camera or smart glasses.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 text-[#00AEEF] rounded-lg"
                    onClick={() => setStatusMessage('Bluetooth camera pairing in progress...')}
                  >
                    Pair
                  </Button>
                </div>
              </Card>

              {/* External Webcam Option */}
              <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 hover:border-[#00AEEF]/40 transition-all cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.2)]">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#00AEEF]/10 flex items-center justify-center flex-shrink-0">
                    <Usb className="w-6 h-6 text-[#00AEEF]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white mb-1">External Webcam (USB / Wi-Fi)</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Manually choose an external webcam connected via USB or Wi-Fi.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 text-[#00AEEF] rounded-lg"
                    onClick={() => setStatusMessage('Scanning for external cameras...')}
                  >
                    Select
                  </Button>
                </div>
              </Card>

              {/* Reconnect Option */}
              <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 hover:border-[#00AEEF]/40 transition-all cursor-pointer shadow-[0_4px_16px_rgba(0,0,0,0.2)]">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#00AEEF]/10 flex items-center justify-center flex-shrink-0">
                    <RefreshCw className="w-6 h-6 text-[#00AEEF]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white mb-1">Reconnect / Change Camera</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Switch to a different available camera device.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-[#00AEEF]/10 border-[#00AEEF]/30 hover:bg-[#00AEEF]/20 text-[#00AEEF] rounded-lg"
                    onClick={handleDisconnect}
                  >
                    Switch
                  </Button>
                </div>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </motion.div>
      </div>

      {/* Status Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[#0B0B0F] to-[#0B0B0F]/95 dark:from-[#0B0B0F] dark:to-[#0B0B0F]/95 light:from-white light:to-white/95 backdrop-blur-sm border-t border-[#00AEEF]/20 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            statusMessage.includes('success') || statusMessage.includes('connected') 
              ? 'bg-green-500' 
              : statusMessage.includes('failed') || statusMessage.includes('denied')
              ? 'bg-red-500'
              : statusMessage.includes('progress') || statusMessage.includes('Waiting')
              ? 'bg-yellow-500 animate-pulse'
              : 'bg-blue-500'
          }`} />
          <p className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600">
            {statusMessage}
          </p>
        </div>
      </div>
    </div>
  );
}
