import { useState, useRef, useEffect, MutableRefObject } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, Eye, EyeOff, Camera, PlayCircle, StopCircle, AlertTriangle, Activity } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import type { Screen } from '../App';
import drowsinessDetection, { type DetectionResult, type EyeStatus } from '../services/drowsinessDetection';
import alarmService from '../services/alarmService';

interface HomeScreenProps {
  isDetectionActive: boolean;
  onStartDetection: () => void;
  onStopDetection: () => void;
  connectedCamera: string | null;
  onNavigate: (screen: Screen, options?: { autoConnect?: boolean }) => void;
  onSOS: () => void;
  onEnterDrivingMode: () => void;
  showAlert?: boolean;
  onStopAlarm?: () => void;
  cameraStreamRef: MutableRefObject<MediaStream | null>;
  settings?: {
    sensitivity: number;
    eyeClosureThreshold: number;
    alarmSound: boolean;
    vibration: boolean;
    voiceAlert: boolean;
    alarmTone: string;
  };
}

export default function HomeScreen({
  isDetectionActive,
  onStartDetection,
  onStopDetection,
  connectedCamera,
  onNavigate,
  onSOS,
  onEnterDrivingMode,
  showAlert = false,
  onStopAlarm,
  cameraStreamRef,
  settings
}: HomeScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Use shared stream ref from parent instead of local ref
  const streamRef = cameraStreamRef;
  const [cameraError, setCameraError] = useState(false);
  
  // Drowsiness detection states
  const [eyeStatus, setEyeStatus] = useState<EyeStatus>('Not detected');
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  // Initialize camera when connected
  useEffect(() => {
    const initCamera = async () => {
      // If stream already exists in shared ref, just use it
      if (connectedCamera && videoRef.current) {
        if (streamRef.current) {
          // Use existing stream
          console.log('HomeScreen: attaching existing shared stream to video', streamRef.current, videoRef.current);
          videoRef.current.srcObject = streamRef.current;
          // Ensure playback begins (may be blocked by autoplay policies)
          videoRef.current.play().catch((err) => console.warn('HomeScreen video.play() rejected:', err));
          setCameraError(false);
          return;
        }
        
        // Otherwise create new stream
        try {
          // Check if getUserMedia is supported
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            console.error('getUserMedia is not supported');
            setCameraError(true);
            return;
          }

          // Use optimized constraints for faster initialization
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
              facingMode: 'user',
              width: { ideal: 640 },
              height: { ideal: 480 }
            },
            audio: false
          });
          
          streamRef.current = stream;
          console.log('HomeScreen: obtained and attaching new stream', stream, videoRef.current);
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((err) => console.warn('HomeScreen video.play() rejected after new stream:', err));
          setCameraError(false);
        } catch (error: any) {
          console.error('Error accessing camera in HomeScreen:', error);
          setCameraError(true);
        }
      }
    };

    initCamera();

    // Cleanup function - DON'T stop the stream as it's shared
    return () => {
      // Stream is managed by App.tsx, don't stop it here
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [connectedCamera]);

  // If a shared stream becomes available but video element wasn't ready when
  // initCamera ran, attempt a couple of retries to attach it. This handles the
  // race where the ref is set before the video node mounts.
  useEffect(() => {
    if (!connectedCamera) return;
    if (streamRef.current && videoRef.current && videoRef.current.srcObject !== streamRef.current) {
      console.log('HomeScreen retry attach: attaching stream to video (retry)', streamRef.current, videoRef.current);
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch((err) => console.warn('HomeScreen retry video.play() rejected:', err));
    } else if (streamRef.current && !videoRef.current) {
      // try again after short delays
      const t1 = setTimeout(() => {
        if (streamRef.current && videoRef.current) {
          console.log('HomeScreen delayed attach (100ms)');
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch((err) => console.warn('HomeScreen delayed video.play() rejected:', err));
        }
      }, 100);
      const t2 = setTimeout(() => {
        if (streamRef.current && videoRef.current) {
          console.log('HomeScreen delayed attach (500ms)');
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch((err) => console.warn('HomeScreen delayed video.play() rejected:', err));
        }
      }, 500);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [connectedCamera]);

  // Initialize drowsiness detection when isDetectionActive changes
  useEffect(() => {
    const initDetection = async () => {
      if (!isDetectionActive || !videoRef.current) {
        // Stop detection if inactive
        if (drowsinessDetection.getStatus().isRunning) {
          drowsinessDetection.stopDetection();
        }
        return;
      }

      try {
        setIsInitializing(true);
        setDetectionError(null);
        
        console.log('🎬 Initializing drowsiness detection...');
        
        // Configure alarm service based on settings
        if (settings) {
          alarmService.updateSettings({
            enabled: settings.alarmSound,
            volume: 80, // Default volume, will be overridden by alert settings
            tone: settings.alarmTone as any,
            vibration: settings.vibration,
            voiceAlert: settings.voiceAlert
          });
          
          // Configure detection alarm
          drowsinessDetection.setAlarmEnabled(settings.alarmSound);
          
          // Convert eye closure threshold (in seconds) to milliseconds
          const thresholdMs = settings.eyeClosureThreshold * 1000;
          drowsinessDetection.setEyeClosureThreshold(thresholdMs);
          
          // Set alarm cooldown to prevent spam (default 10 seconds)
          drowsinessDetection.setAlarmCooldown(10000);
          
          console.log(`⚙️ Detection configured: Eye closure threshold = ${settings.eyeClosureThreshold}s, Alarm = ${settings.alarmSound ? 'ON' : 'OFF'}, Tone = ${settings.alarmTone}`);
        }
        
        // Initialize with video and canvas elements
        await drowsinessDetection.initialize(
          videoRef.current,
          canvasRef.current || undefined
        );

        // Subscribe to detection results
        const unsubscribe = drowsinessDetection.onDetection((result: DetectionResult) => {
          setEyeStatus(result.eyeStatus);
          setDetectionResult(result);
          
          // Log for debugging
          console.log('👁️ Detection:', {
            eyes: result.eyeStatus,
            leftEye: result.leftEyeOpen ? 'Open' : 'Closed',
            rightEye: result.rightEyeOpen ? 'Open' : 'Closed',
            pitch: result.headOrientation.pitch,
            yaw: result.headOrientation.yaw,
            roll: result.headOrientation.roll
          });
        });

        // Start detection
        await drowsinessDetection.startDetection();
        
        setIsInitializing(false);
        console.log('✅ Drowsiness detection started');

        // Cleanup function
        return () => {
          unsubscribe();
        };
      } catch (error) {
        console.error('❌ Failed to initialize detection:', error);
        setDetectionError(error instanceof Error ? error.message : 'Failed to start detection');
        setIsInitializing(false);
      }
    };

    initDetection();
    
    // Cleanup on unmount or when detection stops
    return () => {
      if (drowsinessDetection.getStatus().isRunning) {
        drowsinessDetection.stopDetection();
      }
    };
  }, [isDetectionActive]);

  const handleDetectionToggle = () => {
    if (isDetectionActive) {
      onStopDetection();
    } else {
      onStartDetection();
    }
  };

  return (
    <div className="min-h-screen h-full flex flex-col bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-gray-50 light:via-white light:to-gray-50 p-6 pb-24 relative overflow-y-auto">
      {/* Alarm Active Banner - Top of screen */}
      {showAlert && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="absolute top-0 left-0 right-0 z-50"
        >
          <motion.div
            animate={{
              backgroundColor: ['rgba(220, 38, 38, 0.95)', 'rgba(239, 68, 68, 0.95)', 'rgba(220, 38, 38, 0.95)']
            }}
            transition={{ duration: 1, repeat: Infinity }}
            className="w-full py-3 px-6 flex items-center justify-center gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.5)]"
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              <AlertTriangle className="w-5 h-5 text-white" />
            </motion.div>
            <span className="text-white">⚠️ DROWSINESS ALERT ACTIVE!</span>
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
            >
              <AlertTriangle className="w-5 h-5 text-white" />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
      
      {/* Add padding when alert is active */}
      <div className={showAlert ? 'pt-12' : ''}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        {/* Alarm indicator on left */}
        {showAlert ? (
          <motion.div
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center border-2 border-red-500"
          >
            <AlertTriangle className="w-5 h-5 text-red-500" />
          </motion.div>
        ) : (
          <div className="w-10" />
        )}
        
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2"
        >
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            showAlert 
              ? 'bg-gradient-to-br from-red-500 to-red-700 shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse'
              : 'bg-gradient-to-br from-[#00AEEF] to-[#0066FF] shadow-[0_0_20px_rgba(0,174,239,0.5)]'
          }`}>
            <Eye className="w-5 h-5 text-white" />
          </div>
          <h1 className={`text-2xl tracking-wider ${
            showAlert 
              ? 'text-red-400 dark:text-red-400 light:text-red-600'
              : 'text-white dark:text-white light:text-gray-900'
          }`}>
            VIGIL <span className={showAlert ? 'text-red-500' : 'text-[#00AEEF]'}>DRIVE</span>
          </h1>
        </motion.div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onNavigate('settings')}
          className="hover:bg-[#00AEEF]/10"
        >
          <Settings className="w-6 h-6 text-[#00AEEF]" />
        </Button>
      </div>

      {/* Camera Preview */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative rounded-3xl overflow-hidden mb-4 bg-gradient-to-br from-[#1a2332] to-[#0f1419] shadow-[0_8px_32px_rgba(0,0,0,0.4)] border-2 border-[#00AEEF]/20"
        style={{ height: '50vh', minHeight: '280px' }}
      >
        {!connectedCamera ? (
          /* Camera disconnected state */
          <div className="absolute inset-0 bg-gradient-to-br from-[#2a3544] via-[#1a2332] to-[#0f1419] flex items-center justify-center">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-[#1a2332] border-2 border-gray-600/30 flex items-center justify-center">
                <Camera className="w-12 h-12 text-gray-500" />
              </div>
              <p className="text-gray-400">Camera Disconnected</p>
              <p className="text-xs text-gray-500 mt-2">Connect a device to start monitoring</p>
            </div>
          </div>
        ) : cameraError ? (
          /* Camera error state */
          <div className="absolute inset-0 bg-gradient-to-br from-[#2a3544] via-[#1a2332] to-[#0f1419] flex items-center justify-center">
            <div className="text-center px-6">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center">
                <Camera className="w-12 h-12 text-red-500" />
              </div>
              <p className="text-red-400 mb-2">Camera Access Error</p>
              <p className="text-xs text-gray-500 mb-4">Unable to access camera feed</p>
              <Button
                onClick={() => onNavigate('connection', { autoConnect: true })}
                variant="outline"
                className="bg-[#1a1f2e] border-[#00AEEF]/30 hover:bg-[#00AEEF]/10 text-sm"
              >
                Reconnect Camera
              </Button>
            </div>
          </div>
        ) : (
          /* Live camera feed with detection overlay */
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-contain"
            />
            
            {/* Canvas for detection visualization (overlays video when detection active) */}
            {isDetectionActive && (
              <canvas
                ref={canvasRef}
                width={640}
                height={480}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{ zIndex: 10 }}
              />
            )}

            {/* Detection Status Overlay */}
            {isDetectionActive && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-4 left-4 right-4 z-40"
              >
                <div className="bg-black/80 backdrop-blur-md rounded-2xl border border-[#00AEEF]/30 p-4 shadow-2xl">
                  {/* Eye Status - Main Display */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {eyeStatus === 'Open' ? (
                        <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center">
                          <Eye className="w-6 h-6 text-green-400" />
                        </div>
                      ) : eyeStatus === 'Closed' ? (
                        <motion.div
                          animate={{ scale: [1, 1.1, 1] }}
                          transition={{ duration: 0.5, repeat: Infinity }}
                          className="w-12 h-12 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center"
                        >
                          <EyeOff className="w-6 h-6 text-red-400" />
                        </motion.div>
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gray-500/20 border-2 border-gray-500 flex items-center justify-center">
                          <Activity className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Eye Status</div>
                        <div className={`text-lg font-bold ${
                          eyeStatus === 'Open' ? 'text-green-400' :
                          eyeStatus === 'Closed' ? 'text-red-400' :
                          'text-gray-400'
                        }`}>
                          {eyeStatus}
                        </div>
                      </div>
                    </div>

                    {/* Detection Confidence */}
                    {detectionResult && detectionResult.faceDetected && (
                      <div className="text-right">
                        <div className="text-xs text-gray-400 mb-1">Confidence</div>
                        <div className="text-sm text-white">
                          {(detectionResult.confidence * 100).toFixed(0)}%
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Head Orientation */}
                  {detectionResult && detectionResult.faceDetected && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-[#00AEEF]/10 rounded-lg px-2 py-1.5 border border-[#00AEEF]/30">
                        <div className="text-gray-400 mb-0.5">Pitch</div>
                        <div className="text-white font-medium">{detectionResult.headOrientation.pitch}°</div>
                      </div>
                      <div className="bg-[#00AEEF]/10 rounded-lg px-2 py-1.5 border border-[#00AEEF]/30">
                        <div className="text-gray-400 mb-0.5">Yaw</div>
                        <div className="text-white font-medium">{detectionResult.headOrientation.yaw}°</div>
                      </div>
                      <div className="bg-[#00AEEF]/10 rounded-lg px-2 py-1.5 border border-[#00AEEF]/30">
                        <div className="text-gray-400 mb-0.5">Roll</div>
                        <div className="text-white font-medium">{detectionResult.headOrientation.roll}°</div>
                      </div>
                    </div>
                  )}

                  {/* Error Display */}
                  {detectionError && (
                    <div className="mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                      <div className="text-xs text-red-400">{detectionError}</div>
                    </div>
                  )}

                  {/* Initializing State */}
                  {isInitializing && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-3 h-3 border-2 border-[#00AEEF] border-t-transparent rounded-full"
                      />
                      <span>Initializing detection...</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </>
        )}

        {/* Camera label with blue indicator */}
        <div className="absolute top-4 left-4 z-40">
          <Badge className="bg-black/70 backdrop-blur-sm text-white border-[#00AEEF]/40 shadow-lg px-3 py-1.5">
            <div className="w-2 h-2 rounded-full bg-[#00AEEF] mr-2 shadow-[0_0_8px_rgba(0,174,239,0.8)]" />
            {connectedCamera || 'Front Camera'}
          </Badge>
        </div>

        {/* Recording indicator */}
        {isDetectionActive && (
          <motion.div
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute top-4 right-4 z-40 flex items-center gap-2 bg-black/70 backdrop-blur-sm px-3 py-1.5 rounded-full border border-red-500/40 shadow-lg"
          >
            <motion.div 
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.9)]" 
            />
            <span className="text-xs text-white">REC</span>
          </motion.div>
        )}
      </motion.div>

      {/* Stop Alarm Button - Only shown when alarm is active */}
      {showAlert && onStopAlarm && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="mb-3"
        >
          <motion.div
            animate={{
              scale: [1, 1.03, 1],
              boxShadow: [
                '0 8px 24px rgba(239, 68, 68, 0.4)',
                '0 12px 32px rgba(239, 68, 68, 0.6)',
                '0 8px 24px rgba(239, 68, 68, 0.4)'
              ]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          >
            <Button
              onClick={onStopAlarm}
              className="w-full h-20 rounded-2xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 border-2 border-red-400 shadow-[0_8px_24px_rgba(239,68,68,0.5)] relative overflow-hidden"
            >
              {/* Animated background pulse */}
              <motion.div
                animate={{
                  opacity: [0.3, 0.6, 0.3],
                  scale: [1, 1.5, 1]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
                className="absolute inset-0 bg-red-400 blur-xl"
              />
              
              {/* Button content */}
              <div className="relative z-10 flex flex-col items-center justify-center">
                <div className="flex items-center gap-3 mb-1">
                  <AlertTriangle className="w-6 h-6 animate-pulse" />
                  <span className="text-xl">STOP ALARM</span>
                  <AlertTriangle className="w-6 h-6 animate-pulse" />
                </div>
                <span className="text-xs text-red-100">Tap to stop the drowsiness alert</span>
              </div>
            </Button>
          </motion.div>
        </motion.div>
      )}

      {/* Start/Stop Detection Button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-3"
      >
        <Button
          onClick={handleDetectionToggle}
          disabled={!connectedCamera}
          className={`w-full h-16 rounded-2xl transition-all duration-300 ${
            isDetectionActive
              ? 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-[0_8px_24px_rgba(220,38,38,0.4)] border-2 border-red-500/50'
              : connectedCamera
              ? 'bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] shadow-[0_8px_24px_rgba(0,174,239,0.4)] border-2 border-[#00AEEF]/50'
              : 'bg-gray-800/50 text-gray-500 cursor-not-allowed border-2 border-gray-700/30'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            {isDetectionActive ? (
              <>
                <StopCircle className="w-5 h-5" />
                <span>Stop Detection</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-5 h-5" />
                <span>Start Detection</span>
              </>
            )}
          </div>
        </Button>
        {!connectedCamera && (
          <p className="text-xs text-gray-500 text-center mt-2">
            Connect a camera to start detection
          </p>
        )}
      </motion.div>

      {/* SOS Emergency Alert & Stop Alarm Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-4 flex gap-3"
      >
        {/* SOS Emergency Alert Button - Half Width */}
        <Button
          onClick={onSOS}
          variant="outline"
          className="flex-1 h-14 rounded-2xl bg-red-900/20 dark:bg-red-900/20 light:bg-red-50 border-2 border-red-500/50 light:border-red-300 hover:bg-red-500/30 hover:border-red-500 text-red-400 dark:text-red-400 light:text-red-600 hover:text-red-300 transition-all shadow-lg"
        >
          <div className="flex flex-col items-center">
            <AlertTriangle className="w-5 h-5 mb-1" />
            <span className="text-xs">SOS Alert</span>
          </div>
        </Button>

        {/* Stop Alarm Button - Half Width */}
        <Button
          onClick={onStopAlarm}
          disabled={!showAlert}
          variant="outline"
          className={`flex-1 h-14 rounded-2xl transition-all shadow-lg ${
            showAlert
              ? 'bg-yellow-900/30 dark:bg-yellow-900/30 light:bg-yellow-50 border-2 border-yellow-500/60 light:border-yellow-400 hover:bg-yellow-500/40 hover:border-yellow-400 text-yellow-400 dark:text-yellow-400 light:text-yellow-600 hover:text-yellow-300'
              : 'bg-gray-800/20 dark:bg-gray-800/20 light:bg-gray-100 border-2 border-gray-600/30 light:border-gray-300 text-gray-500 dark:text-gray-500 light:text-gray-400 cursor-not-allowed'
          }`}
        >
          <div className="flex flex-col items-center">
            {showAlert ? (
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
                className="text-xl mb-1"
              >
                ⏰
              </motion.div>
            ) : (
              <StopCircle className="w-5 h-5 mb-1" />
            )}
            <span className="text-xs">{showAlert ? 'Pause Alarm' : 'Stop Alarm'}</span>
          </div>
        </Button>
      </motion.div>

      {/* Status Info Grid - Below Buttons */}
      <div className="grid grid-cols-2 gap-3">
        {/* Detection Status */}
        <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] dark:from-[#1a2332] dark:to-[#0f1419] light:from-white light:to-gray-50 border border-[#00AEEF]/20 light:border-[#00AEEF]/30 px-4 py-3 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
          <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Detection</div>
          <Badge
            className={`text-xs ${
              isDetectionActive
                ? 'bg-[#00AEEF]/20 text-[#00AEEF] border-[#00AEEF]/50 shadow-[0_0_8px_rgba(0,174,239,0.4)]'
                : 'bg-gray-700/30 dark:bg-gray-700/30 light:bg-gray-200 text-gray-400 dark:text-gray-400 light:text-gray-600 border-gray-600/50 dark:border-gray-600/50 light:border-gray-300'
            }`}
          >
            {isDetectionActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>

        {/* Camera Status */}
        <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] dark:from-[#1a2332] dark:to-[#0f1419] light:from-white light:to-gray-50 border border-[#00AEEF]/20 light:border-[#00AEEF]/30 px-4 py-3 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)] cursor-pointer hover:border-[#00AEEF]/40 transition-colors"
          onClick={() => onNavigate('connection', { autoConnect: !connectedCamera })}
        >
          <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Camera</div>
          <div className="text-xs text-white dark:text-white light:text-gray-900">
            {connectedCamera ? 'Connected' : 'Tap to connect'}
          </div>
        </div>

        {/* Face Detection Status */}
        <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] dark:from-[#1a2332] dark:to-[#0f1419] light:from-white light:to-gray-50 border border-[#00AEEF]/20 light:border-[#00AEEF]/30 px-4 py-3 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
          <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Face Detected</div>
          <div className={`text-xs font-medium ${
            detectionResult?.faceDetected 
              ? 'text-green-400 dark:text-green-400 light:text-green-600' 
              : 'text-gray-400 dark:text-gray-400 light:text-gray-600'
          }`}>
            {isDetectionActive ? (detectionResult?.faceDetected ? 'Yes' : 'No') : 'N/A'}
          </div>
        </div>

        {/* Eyes Status */}
        <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] dark:from-[#1a2332] dark:to-[#0f1419] light:from-white light:to-gray-50 border border-[#00AEEF]/20 light:border-[#00AEEF]/30 px-4 py-3 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.3)] light:shadow-[0_4px_16px_rgba(0,0,0,0.1)]">
          <div className="text-xs text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Eyes</div>
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-medium ${
              eyeStatus === 'Open' 
                ? 'text-green-400 dark:text-green-400 light:text-green-600' 
                : eyeStatus === 'Closed' 
                ? 'text-red-400 dark:text-red-400 light:text-red-600' 
                : 'text-gray-400 dark:text-gray-400 light:text-gray-600'
            }`}>
              {isDetectionActive ? eyeStatus : 'N/A'}
            </span>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
