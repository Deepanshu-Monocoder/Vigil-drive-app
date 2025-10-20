import { motion } from 'motion/react';
import { Home, Clock, Settings, User } from 'lucide-react';
import type { Screen } from '../App';

interface BottomNavProps {
  currentScreen: Screen | 'profile';
  onNavigate: (screen: Screen | 'profile') => void;
}

export default function BottomNav({ currentScreen, onNavigate }: BottomNavProps) {
  const navItems = [
    { id: 'home' as const, icon: Home, label: 'Home' },
    { id: 'history' as const, icon: Clock, label: 'History' },
    { id: 'settings' as const, icon: Settings, label: 'Settings' },
    { id: 'profile' as const, icon: User, label: 'Profile' }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-[#0B0B0F] via-[#0f1419] to-transparent dark:from-[#0B0B0F] dark:via-[#0f1419] light:from-white light:via-gray-50 backdrop-blur-lg border-t border-[#00AEEF]/20 dark:border-[#00AEEF]/20 light:border-gray-200">
      <div className="flex justify-around items-center px-4 py-3 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = currentScreen === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="relative flex flex-col items-center gap-1 py-2 px-4 min-w-[70px] transition-all"
            >
              {/* Glow effect for active item */}
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-[#00AEEF]/10 rounded-2xl border border-[#00AEEF]/30"
                  transition={{ type: 'spring', duration: 0.5 }}
                />
              )}

              {/* Icon */}
              <motion.div
                animate={{
                  scale: isActive ? 1.1 : 1,
                  filter: isActive
                    ? 'drop-shadow(0 0 8px rgba(0, 174, 239, 0.8))'
                    : 'drop-shadow(0 0 0px rgba(0, 174, 239, 0))'
                }}
                className="relative"
              >
                <Icon
                  className={`w-6 h-6 ${
                    isActive
                      ? 'text-[#00AEEF]'
                      : 'text-gray-500 dark:text-gray-500 light:text-gray-400'
                  }`}
                />
              </motion.div>

              {/* Label */}
              <span
                className={`text-xs relative ${
                  isActive
                    ? 'text-[#00AEEF]'
                    : 'text-gray-500 dark:text-gray-500 light:text-gray-600'
                }`}
              >
                {item.label}
              </span>

              {/* Active indicator dot */}
              {isActive && (
                <motion.div
                  layoutId="activeDot"
                  className="absolute -top-1 w-1 h-1 rounded-full bg-[#00AEEF] shadow-[0_0_6px_rgba(0,174,239,0.8)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
