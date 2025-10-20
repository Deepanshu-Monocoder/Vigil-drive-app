import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, HandMetal } from 'lucide-react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

interface AlertModalProps {
  onDismiss: () => void;
  onSnooze: () => void;
  flashScreen?: boolean;
}

export default function AlertModal({ onDismiss, onSnooze, flashScreen = false }: AlertModalProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdTimeout, setHoldTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isHolding) {
      const interval = setInterval(() => {
        setHoldProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            onDismiss();
            return 100;
          }
          return prev + 5;
        });
      }, 100);

      return () => clearInterval(interval);
    } else {
      setHoldProgress(0);
    }
  }, [isHolding, onDismiss]);

  const handleMouseDown = () => {
    setIsHolding(true);
  };

  const handleMouseUp = () => {
    setIsHolding(false);
    setHoldProgress(0);
  };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* Blurred background with optional flash effect */}
      <motion.div 
        className="absolute inset-0 bg-black/70"
        animate={flashScreen ? {
          backgroundColor: ['rgba(0,0,0,0.7)', 'rgba(255,255,255,0.3)', 'rgba(0,0,0,0.7)']
        } : {}}
        transition={flashScreen ? {
          duration: 0.5,
          repeat: Infinity,
          repeatDelay: 0.5
        } : {}}
      />

      {/* Alert Content */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="relative z-10 w-full max-w-sm"
      >
        {/* Pulsing Ring Animation */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={{
              scale: [1, 1.3, 1],
              opacity: [0.5, 0, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="w-full h-full rounded-3xl border-4 border-red-500"
          />
          <motion.div
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.3, 0, 0.3]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.5
            }}
            className="absolute w-full h-full rounded-3xl border-4 border-red-500"
          />
        </div>

        {/* Alert Box */}
        <div className="relative bg-gradient-to-br from-red-950/90 to-red-900/90 border-2 border-red-500 rounded-3xl p-8 shadow-[0_0_60px_rgba(239,68,68,0.8)]">
          {/* Icon */}
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              rotate: [0, 5, -5, 0]
            }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="flex justify-center mb-6"
          >
            <div className="w-24 h-24 rounded-full bg-red-500/20 flex items-center justify-center border-4 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.6)]">
              <AlertTriangle className="w-12 h-12 text-red-500" />
            </div>
          </motion.div>

          {/* Title */}
          <motion.h2
            animate={{ opacity: [1, 0.7, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="text-center text-2xl mb-2 text-red-100"
          >
            ⚠️ Drowsiness Detected!
          </motion.h2>

          <p className="text-center text-red-200 mb-8">
            Please pull over to a safe location and take a break
          </p>

          {/* Soundwave Animation */}
          <div className="flex justify-center gap-1 mb-8">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  scaleY: [1, 2, 1],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: 'easeInOut'
                }}
                className="w-2 h-8 bg-red-500 rounded-full"
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {/* Primary Stop Alarm Button */}
            <motion.div
              animate={{
                scale: [1, 1.05, 1],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            >
              <Button
                onClick={onDismiss}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-2xl h-16 text-xl shadow-[0_4px_20px_rgba(34,197,94,0.6)] border-2 border-green-400"
              >
                ✓ STOP ALARM - I'M AWAKE
              </Button>
            </motion.div>

            {/* Divider */}
            <div className="flex items-center gap-2 my-4">
              <div className="flex-1 border-t border-red-300/30" />
              <span className="text-xs text-red-300/60">or</span>
              <div className="flex-1 border-t border-red-300/30" />
            </div>

            {/* Secondary Actions */}
            <div className="space-y-2">
              {/* Snooze Button */}
              <Button
                onClick={onSnooze}
                variant="outline"
                className="w-full bg-yellow-900/20 border-yellow-500/50 hover:bg-yellow-500/30 text-yellow-300 rounded-xl h-12"
              >
                ⏰ Snooze (30 seconds)
              </Button>

              {/* Hold to confirm (for safety - prevents accidental dismissal) */}
              <div className="relative">
                <Button
                  onMouseDown={handleMouseDown}
                  onMouseUp={handleMouseUp}
                  onTouchStart={handleMouseDown}
                  onTouchEnd={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  variant="outline"
                  className="w-full bg-gray-800/50 border-gray-600 hover:bg-gray-700/50 text-gray-300 rounded-xl h-10 text-sm relative overflow-hidden"
                >
                  {/* Progress background */}
                  <motion.div
                    className="absolute inset-0 bg-gray-700"
                    initial={{ width: '0%' }}
                    animate={{ width: `${holdProgress}%` }}
                    transition={{ duration: 0.1 }}
                  />
                  <div className="relative z-10 flex items-center justify-center gap-2">
                    <HandMetal className="w-4 h-4" />
                    <span className="text-xs">{isHolding ? `Holding... ${Math.floor(holdProgress / 5)}%` : 'Hold 2s to Dismiss'}</span>
                  </div>
                </Button>
                {isHolding && (
                  <div className="absolute -bottom-1 left-0 right-0 px-2">
                    <Progress value={holdProgress} className="h-0.5 bg-gray-900" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
