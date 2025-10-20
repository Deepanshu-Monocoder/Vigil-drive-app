import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Clock, AlertTriangle, TrendingDown, TrendingUp, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts';
import { toast } from 'sonner@2.0.3';
import type { Screen } from '../App';

interface HistoryScreenProps {
  onNavigate: (screen: Screen) => void;
}

const mockSessions = [
  {
    id: '1',
    date: 'Oct 15, 2025',
    time: '08:30 AM',
    duration: '45 min',
    alerts: 0,
    status: 'safe'
  },
  {
    id: '2',
    date: 'Oct 14, 2025',
    time: '06:15 PM',
    duration: '1h 20m',
    alerts: 3,
    status: 'warning'
  },
  {
    id: '3',
    date: 'Oct 14, 2025',
    time: '07:45 AM',
    duration: '35 min',
    alerts: 1,
    status: 'warning'
  },
  {
    id: '4',
    date: 'Oct 13, 2025',
    time: '05:30 PM',
    duration: '52 min',
    alerts: 0,
    status: 'safe'
  },
  {
    id: '5',
    date: 'Oct 12, 2025',
    time: '09:00 AM',
    duration: '1h 5m',
    alerts: 2,
    status: 'warning'
  },
  {
    id: '6',
    date: 'Oct 11, 2025',
    time: '07:20 PM',
    duration: '40 min',
    alerts: 0,
    status: 'safe'
  },
  {
    id: '7',
    date: 'Oct 11, 2025',
    time: '08:00 AM',
    duration: '48 min',
    alerts: 1,
    status: 'warning'
  }
];

const weeklyData = [
  { day: 'Mon', alerts: 2 },
  { day: 'Tue', alerts: 1 },
  { day: 'Wed', alerts: 0 },
  { day: 'Thu', alerts: 3 },
  { day: 'Fri', alerts: 1 },
  { day: 'Sat', alerts: 0 },
  { day: 'Sun', alerts: 0 }
];

export default function HistoryScreen({ onNavigate }: HistoryScreenProps) {
  const [sessions, setSessions] = useState(mockSessions);
  const totalAlerts = sessions.reduce((sum, session) => sum + session.alerts, 0);
  const totalDrives = sessions.length;
  const avgAlertsPerDrive = totalDrives > 0 ? (totalAlerts / totalDrives).toFixed(1) : '0';

  const handleClearHistory = () => {
    setSessions([]);
    toast.success('History cleared successfully');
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
        <h1 className="text-xl text-white dark:text-white light:text-gray-900">Drive History</h1>
        <div className="w-10" />
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
            <div className="text-xs text-gray-400 mb-1">Total Drives</div>
            <div className="text-2xl text-[#00AEEF]">{totalDrives}</div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
            <div className="text-xs text-gray-400 mb-1">Total Alerts</div>
            <div className="text-2xl text-red-400">{totalAlerts}</div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
            <div className="text-xs text-gray-400 mb-1">Avg/Drive</div>
            <div className="text-2xl text-yellow-400">{avgAlertsPerDrive}</div>
          </Card>
        </motion.div>
      </div>

      {/* Weekly Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-6"
      >
        <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-5 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[#00AEEF]">Weekly Alert Trend</h2>
            <div className="flex items-center gap-2 text-sm">
              {totalAlerts < 10 ? (
                <>
                  <TrendingDown className="w-4 h-4 text-green-500" />
                  <span className="text-green-500">Improving</span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4 text-red-500" />
                  <span className="text-red-500">Caution</span>
                </>
              )}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6B7280', fontSize: 12 }}
              />
              <Bar dataKey="alerts" radius={[8, 8, 0, 0]}>
                {weeklyData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.alerts === 0 ? '#22c55e' : entry.alerts <= 2 ? '#00AEEF' : '#ef4444'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </motion.div>

      {/* Session List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600">Recent Sessions</div>
          {sessions.length > 0 && (
            <Button
              onClick={handleClearHistory}
              variant="ghost"
              size="sm"
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Clear History
            </Button>
          )}
        </div>
        {sessions.length === 0 ? (
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] dark:from-[#1a1f2e] dark:to-[#0f1419] light:from-white light:to-gray-50 border-[#00AEEF]/20 p-8 shadow-[0_4px_16px_rgba(0,0,0,0.3)] text-center">
            <Clock className="w-12 h-12 mx-auto mb-3 text-gray-600" />
            <p className="text-gray-400 dark:text-gray-400 light:text-gray-600">No drive sessions yet</p>
          </Card>
        ) : (
          sessions.map((session, index) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + index * 0.05 }}
          >
            <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#00AEEF]/20 p-4 shadow-[0_4px_16px_rgba(0,0,0,0.3)] hover:border-[#00AEEF]/40 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Icon */}
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      session.status === 'safe'
                        ? 'bg-green-500/10'
                        : 'bg-red-500/10'
                    }`}
                  >
                    {session.status === 'safe' ? (
                      <Clock className="w-6 h-6 text-green-500" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-red-500" />
                    )}
                  </div>

                  {/* Info */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span>{session.date}</span>
                      <span className="text-gray-500">•</span>
                      <span className="text-sm text-gray-400">{session.time}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <span>{session.duration}</span>
                      {session.alerts > 0 && (
                        <>
                          <span>•</span>
                          <Badge
                            variant="outline"
                            className="bg-red-500/10 text-red-400 border-red-500/30"
                          >
                            {session.alerts} alert{session.alerts > 1 ? 's' : ''}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status */}
                {session.alerts === 0 && (
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                    Safe
                  </Badge>
                )}
              </div>
            </Card>
          </motion.div>
          ))
        )}
      </div>

      {/* Tips Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-6"
      >
        <Card className="bg-[#00AEEF]/5 border-[#00AEEF]/20 p-4">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-[#00AEEF]/20 flex items-center justify-center flex-shrink-0">
              <span className="text-[#00AEEF]">💡</span>
            </div>
            <div>
              <div className="mb-1">Safety Tips</div>
              <p className="text-sm text-gray-300 leading-relaxed">
                {totalAlerts > 5
                  ? 'Consider getting more rest before long drives. Multiple drowsiness alerts detected this week.'
                  : 'Great job! Keep maintaining good sleep habits for safer driving.'}
              </p>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
