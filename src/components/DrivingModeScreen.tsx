import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';

interface DrivingModeScreenProps {
  isDetectionActive: boolean;
  onStop: () => void;
  onSOS: () => void;
}

export default function DrivingModeScreen({
  isDetectionActive,
  onStop,
  onSOS
}: DrivingModeScreenProps) {
  const [eyesOpen, setEyesOpen] = useState(true);

  // Simulate eye detection
  useEffect(() => {
    if (isDetectionActive) {
      const interval = setInterval(() => {
        setEyesOpen(Math.random() > 0.2);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isDetectionActive]);

  return (
    <div className="h-screen bg-black flex flex-col">
      {/* Camera Preview - Full Screen */}
      <div className="flex-1 relative bg-gradient-to-br from-gray-800/50 to-gray-900/50">
        {/* Close Button */}
        <Button
          onClick={onStop}
          size="icon"
          className="absolute top-4 right-4 z-10 w-12 h-12 rounded-full bg-black/60 hover:bg-black/80 border border-[#00AEEF]/30"
        >
          <X className="w-6 h-6 text-white" />
        </Button>

        {/* Status Indicator */}
        <div className="absolute top-4 left-4 z-10">
          <motion.div
            animate={{
              boxShadow: isDetectionActive
                ? '0 0 20px rgba(0, 174, 239, 0.6)'
                : '0 0 10px rgba(107, 114, 128, 0.3)'
            }}
            className={`px-6 py-3 rounded-2xl backdrop-blur-md border-2 ${
              isDetectionActive
                ? 'bg-[#00AEEF]/20 border-[#00AEEF]'
                : 'bg-gray-700/40 border-gray-600'
            }`}
          >
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className={`w-3 h-3 rounded-full ${
                  isDetectionActive ? 'bg-[#00AEEF]' : 'bg-gray-500'
                }`}
              />
              <span className="text-xl text-white">
                {isDetectionActive ? 'Monitoring Active' : 'Inactive'}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Eye Status - Center */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <motion.div
            animate={{
              scale: eyesOpen ? 1 : 1.1,
              boxShadow: eyesOpen
                ? '0 0 40px rgba(34, 197, 94, 0.6)'
                : '0 0 40px rgba(239, 68, 68, 0.8)'
            }}
            className={`w-32 h-32 rounded-full flex items-center justify-center backdrop-blur-md border-4 ${
              eyesOpen
                ? 'bg-green-500/20 border-green-500'
                : 'bg-red-500/20 border-red-500'
            }`}
          >
            {eyesOpen ? (
              <Eye className="w-16 h-16 text-green-400" />
            ) : (
              <EyeOff className="w-16 h-16 text-red-400" />
            )}
          </motion.div>

          <div className="text-center mt-4">
            <motion.p
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-2xl text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
            >
              {eyesOpen ? 'Eyes Open' : 'Eyes Closed'}
            </motion.p>
          </div>
        </div>

        {/* SOS Button - Bottom Right */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="absolute bottom-8 right-8"
        >
          <Button
            onClick={onSOS}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 shadow-[0_0_40px_rgba(239,68,68,0.8)] border-4 border-red-400"
          >
            <div className="flex flex-col items-center">
              <AlertCircle className="w-8 h-8" />
              <span className="text-xs mt-1">SOS</span>
            </div>
          </Button>
        </motion.div>

        {/* Instructions - Bottom Center */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <div className="bg-black/60 backdrop-blur-md px-6 py-3 rounded-2xl border border-[#00AEEF]/30">
            <p className="text-white text-center">
              Tap <span className="text-[#00AEEF]">X</span> to exit Driving Mode
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
