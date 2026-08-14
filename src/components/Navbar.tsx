import React from 'react';
import { 
  Activity, 
  UserCheck, 
  Stethoscope, 
  BarChart3, 
  Clock, 
  Bell
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import type { UserRole } from '../types/hospital';

export const Navbar: React.FC = () => {
  const { currentRole, setCurrentRole, queueItems } = useHospitalStore();
  const [time, setTime] = React.useState(new Date().toLocaleTimeString());

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const waitingCount = queueItems.filter(q => q.status === 'WAITING' || q.status === 'TRIAGED').length;
  const inConsultCount = queueItems.filter(q => q.status === 'IN_CONSULTATION').length;
  const criticalCount = queueItems.filter(q => q.triageEvent?.triageCategory === 'IMMEDIATE' && q.status === 'WAITING').length;

  const roleNavItems: { role: UserRole; label: string; icon: React.ReactNode; badge?: number }[] = [
    { role: 'PATIENT', label: 'Patient Portal', icon: <UserCheck className="w-4 h-4" /> },
    { role: 'TRIAGE_NURSE', label: 'Triage & Intake', icon: <Activity className="w-4 h-4" />, badge: waitingCount },
    { role: 'DOCTOR', label: 'Doctor Suite', icon: <Stethoscope className="w-4 h-4" />, badge: inConsultCount },
    { role: 'ADMIN', label: 'Admin Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-wide">PULSE<span className="text-cyan-400">QUEUE</span></h1>
            <p className="text-[11px] text-slate-400">Hospital Queue & Emergency Network</p>
          </div>
        </div>

        {/* Live Metrics Quick Strip */}
        <div className="hidden lg:flex items-center gap-4 bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-mono text-white font-medium">{time}</span>
          </div>
          <div className="h-3 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-300">Waiting: <strong className="text-white">{waitingCount}</strong></span>
          </div>
          <div className="h-3 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-slate-300">In Consult: <strong className="text-white">{inConsultCount}</strong></span>
          </div>
          {criticalCount > 0 && (
            <>
              <div className="h-3 w-px bg-slate-700" />
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-500/20 text-red-400 rounded-md border border-red-500/40">
                <Bell className="w-3 h-3" />
                <span>Critical: <strong>{criticalCount}</strong></span>
              </div>
            </>
          )}
        </div>

        {/* Role Navigation Switcher */}
        <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800 shadow-inner">
          {roleNavItems.map((item) => {
            const isActive = currentRole === item.role;
            return (
              <button
                key={item.role}
                onClick={() => setCurrentRole(item.role)}
                className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                    isActive ? 'bg-white text-cyan-900' : 'bg-slate-700 text-slate-200'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </div>
    </header>
  );
};
