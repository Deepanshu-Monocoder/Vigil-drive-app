import { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, Mail, Lock, User, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';

interface LoginScreenProps {
  onLogin: (isNewUser: boolean, email: string) => void;
  onGuest: () => void;
}

export default function LoginScreen({ onLogin, onGuest }: LoginScreenProps) {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.email || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    if (isSignup && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    // Simulate login/signup
    onLogin(isSignup, formData.email);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B0B0F] via-[#10121A] to-[#0B0B0F] flex flex-col items-center justify-center p-6 dark:from-[#0B0B0F] dark:via-[#10121A] dark:to-[#0B0B0F] light:from-[#0B0B0F] light:via-[#10121A] light:to-[#0B0B0F]">
      {/* Animated background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1]
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-[#00AEEF] blur-[120px]"
        />
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.05, 0.15, 0.05]
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 1
          }}
          className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[#0066FF] blur-[120px]"
        />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00AEEF] to-[#0066FF] flex items-center justify-center shadow-[0_0_40px_rgba(0,174,239,0.6)]">
              <Eye className="w-8 h-8" />
            </div>
          </div>
          <h1 className="text-3xl mb-2 text-white">
            VIGIL <span className="text-[#00AEEF]">DRIVE</span>
          </h1>
          <p className="text-gray-400">Stay Awake. Stay Safe.</p>
        </motion.div>

        {/* Login/Signup Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e]/95 to-[#0f1419]/95 border-[#00AEEF]/30 p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-sm">
            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2"
              >
                <AlertCircle className="w-5 h-5 text-red-400" />
                <span className="text-sm text-red-300">{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email/Mobile Field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">
                  Email or Mobile
                </Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#00AEEF]" />
                  <Input
                    id="email"
                    type="text"
                    placeholder="Enter email or mobile number"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      setError('');
                    }}
                    className="pl-12 h-12 bg-[#0f1419] border-2 border-[#00AEEF]/30 focus:border-[#00AEEF] rounded-xl text-white placeholder:text-gray-500"
                    required
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#00AEEF]" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password (min 6 characters)"
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      setError('');
                    }}
                    className="pl-12 pr-12 h-12 bg-[#0f1419] border-2 border-[#00AEEF]/30 focus:border-[#00AEEF] rounded-xl text-white placeholder:text-gray-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#00AEEF] transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password (only for signup) */}
              {isSignup && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <Label htmlFor="confirmPassword" className="text-white">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#00AEEF]" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Re-enter password"
                      value={formData.confirmPassword}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          confirmPassword: e.target.value
                        });
                        setError('');
                      }}
                      className="pl-12 h-12 bg-[#0f1419] border-2 border-[#00AEEF]/30 focus:border-[#00AEEF] rounded-xl text-white placeholder:text-gray-500"
                      required={isSignup}
                    />
                  </div>
                </motion.div>
              )}

              {/* Forgot Password Link */}
              {!isSignup && (
                <div className="text-right">
                  <button
                    type="button"
                    className="text-sm text-[#00AEEF] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-[#00AEEF] to-[#0066FF] hover:from-[#00AEEF] hover:to-[#0055DD] rounded-xl shadow-[0_4px_20px_rgba(0,174,239,0.4)] border-2 border-[#00AEEF]/50 text-white"
              >
                {isSignup ? 'Create Account' : 'Login'}
              </Button>

              {/* Toggle Sign Up / Login */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsSignup(!isSignup);
                    setError('');
                  }}
                  className="text-sm text-gray-300"
                >
                  {isSignup ? (
                    <>
                      Already have an account?{' '}
                      <span className="text-[#00AEEF] hover:underline">
                        Login
                      </span>
                    </>
                  ) : (
                    <>
                      Don't have an account?{' '}
                      <span className="text-[#00AEEF] hover:underline">
                        Sign Up
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#00AEEF]/20" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-[#1a1f2e] text-gray-500">or</span>
                </div>
              </div>

              {/* Continue as Guest */}
              <Button
                type="button"
                onClick={onGuest}
                variant="outline"
                className="w-full h-12 bg-[#1a1f2e] border-2 border-[#00AEEF]/30 hover:bg-[#00AEEF]/10 hover:border-[#00AEEF]/50 rounded-xl text-white"
              >
                <User className="w-5 h-5 mr-2 text-[#00AEEF]" />
                Continue as Guest
              </Button>
            </form>
          </Card>
        </motion.div>

        {/* Footer Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 text-center text-xs text-gray-500"
        >
          <p>By continuing, you agree to our Terms of Service</p>
          <p>and Privacy Policy</p>
        </motion.div>
      </div>
    </div>
  );
}
