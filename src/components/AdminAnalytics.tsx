import React from 'react';
import { 
  BarChart3, 
  Clock, 
  TrendingUp, 
  Users, 
  AlertTriangle, 
  Activity, 
  Building2,
  Zap
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  AreaChart, 
  Area 
} from 'recharts';
import { useHospitalStore } from '../store/useHospitalStore';

export const AdminAnalytics: React.FC = () => {
  const { queueItems, doctorRooms } = useHospitalStore();

  const totalPatients = queueItems.length;
  const completedCount = queueItems.filter((q) => q.status === 'COMPLETED').length;
  const emergencyCount = queueItems.filter((q) => q.triageEvent?.triageCategory === 'EMERGENCY' || q.triageEvent?.triageCategory === 'IMMEDIATE').length;

  const avgWaitTime = Math.round(
    queueItems.reduce((acc, q) => acc + q.estimatedWaitMin, 0) / (queueItems.length || 1)
  );

  const triageWaitData = [
    { category: 'Immediate (Cat 1)', waitTime: 0, count: queueItems.filter((q) => q.triageEvent?.triageCategory === 'IMMEDIATE').length },
    { category: 'Emergency (Cat 2)', waitTime: 6, count: queueItems.filter((q) => q.triageEvent?.triageCategory === 'EMERGENCY').length },
    { category: 'Urgent (Cat 3)', waitTime: 18, count: queueItems.filter((q) => q.triageEvent?.triageCategory === 'URGENT').length },
    { category: 'Semi-Urgent (Cat 4)', waitTime: 32, count: queueItems.filter((q) => q.triageEvent?.triageCategory === 'SEMI_URGENT').length },
    { category: 'Non-Urgent (Cat 5)', waitTime: 55, count: queueItems.filter((q) => q.triageEvent?.triageCategory === 'NON_URGENT').length },
  ];

  const hourlyData = [
    { hour: '08:00', arrivals: 12, served: 10 },
    { hour: '09:00', arrivals: 24, served: 18 },
    { hour: '10:00', arrivals: 35, served: 28 },
    { hour: '11:00', arrivals: 42, served: 38 },
    { hour: '12:00', arrivals: 38, served: 36 },
    { hour: '13:00', arrivals: 29, served: 31 },
    { hour: '14:00', arrivals: 33, served: 30 },
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 glass-panel p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" /> Hospital Executive Analytics & Flow Control
          </h2>
          <p className="text-xs text-slate-400">
            Real-time throughput metrics, wait time distribution, department bottleneck alerts, and staffing insights.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300">
          <Activity className="w-4 h-4 text-emerald-400 animate-pulse" /> Live Telemetry Feed
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Average Hospital Wait Time</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white font-mono">{avgWaitTime}</span>
            <span className="text-xs text-slate-400">mins</span>
            <span className="text-[11px] text-emerald-400 font-semibold ml-auto flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" /> -14% vs avg
            </span>
          </div>
          <p className="text-[11px] text-slate-500">Target response time under 20 mins</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Served Patient Throughput</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white font-mono">{completedCount}</span>
            <span className="text-xs text-slate-400">/ {totalPatients} total</span>
            <span className="text-[11px] text-cyan-400 font-semibold ml-auto">
              {Math.round((completedCount / (totalPatients || 1)) * 100)}% served
            </span>
          </div>
          <p className="text-[11px] text-slate-500">Completed consultations today</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>High Risk Emergency Cases</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-red-400 font-mono">{emergencyCount}</span>
            <span className="text-xs text-slate-400">patients</span>
          </div>
          <p className="text-[11px] text-slate-500">Category 1 & 2 triaged cases</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Active Doctor Workstations</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-400 font-mono">{doctorRooms.length}</span>
            <span className="text-xs text-slate-400">rooms active</span>
          </div>
          <p className="text-[11px] text-slate-500">100% operational efficiency</p>
        </div>

      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" /> Wait Time Distribution by ESI Triage Level
            </h3>
            <span className="text-xs text-slate-400">Target vs Actual</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={triageWaitData}>
                <XAxis dataKey="category" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} unit="m" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="waitTime" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> Hourly Patient Intake vs Throughput
            </h3>
            <span className="text-xs text-slate-400">Peak Capacity Trend</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="arrivalsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="servedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="arrivals" stroke="#f59e0b" fillOpacity={1} fill="url(#arrivalsGrad)" name="New Check-Ins" />
                <Area type="monotone" dataKey="served" stroke="#10b981" fillOpacity={1} fill="url(#servedGrad)" name="Consultations Served" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Bottleneck Analysis & Resource Re-Allocation Alert */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" /> AI Bottleneck Analyzer & Resource Allocation Insights
          </h3>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full">
            OPTIMAL CAPACITY
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-bold">
              <span>Emergency Room Load</span>
              <span className="text-cyan-400 font-mono">Normal (62%)</span>
            </div>
            <p className="text-slate-400">
              Average wait time in ER Bay is 14 minutes. 4 attending physicians currently active.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-bold">
              <span>Cardiology Suite Load</span>
              <span className="text-amber-400 font-mono">Moderate (78%)</span>
            </div>
            <p className="text-slate-400">
              Cardiology queue has 2 patients with high wait escalation. Recommend opening Room 202 if intake increases.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-bold">
              <span>General Medicine</span>
              <span className="text-emerald-400 font-mono">Efficient (45%)</span>
            </div>
            <p className="text-slate-400">
              Intake throughput is exceeding check-in rate. Zero backlog reported.
            </p>
          </div>

        </div>
      </div>

    </div>
  );
};
