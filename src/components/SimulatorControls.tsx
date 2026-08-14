import React, { useEffect, useState } from 'react';
import { 
  UserPlus, 
  Clock, 
  Zap, 
  Terminal, 
  Sparkles
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import { AuditLogViewer } from './AuditLogViewer';

export const SimulatorControls: React.FC = () => {
  const { 
    isSimulationActive, 
    setSimulationActive, 
    generateRandomPatient, 
    tickEscalation, 
    triggerRaceConditionTest,
    concurrencyLogs,
    auditLogs
  } = useHospitalStore();

  const [isLogOpen, setIsLogOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSimulationActive) return;

    const escTimer = setInterval(() => {
      tickEscalation();
    }, 10000);

    return () => {
      clearInterval(escTimer);
    };
  }, [isSimulationActive, tickEscalation]);

  const handleGeneratePatient = () => {
    const item = generateRandomPatient();
    setToastMsg(`Generated test patient check-in: ${item.ticketNumber} (${item.patient.firstName} ${item.patient.lastName})`);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleAdvanceTime = () => {
    tickEscalation();
    tickEscalation();
    setToastMsg('Advanced queue time by +10 mins. Dynamic priority scores escalated.');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleRunRaceTest = async () => {
    const res = await triggerRaceConditionTest();
    setToastMsg(`Twin Doctor Pull Triggered! Success: ${res.successCount}, Blocked by Lock: ${res.blockedCount}`);
    setTimeout(() => setToastMsg(null), 5000);
  };

  return (
    <>
      <div className="fixed bottom-4 right-4 left-4 max-w-4xl mx-auto z-30">
        
        {toastMsg && (
          <div className="mb-2 p-3 rounded-xl glass-panel-glow border-cyan-500/50 text-cyan-300 text-xs font-semibold flex items-center justify-between shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>{toastMsg}</span>
            </div>
            <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white">✕</button>
          </div>
        )}

        <div className="glass-panel p-2.5 rounded-2xl border border-slate-700/80 shadow-2xl flex flex-wrap items-center justify-between gap-2 bg-slate-900/90">
          
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setSimulationActive(!isSimulationActive)}
              className="flex items-center gap-1.5 font-bold"
            >
              {isSimulationActive ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 pulse-emerald" />
                  <span className="text-emerald-400">Simulation LIVE</span>
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="text-amber-400">Simulation PAUSED</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            
            <button
              onClick={handleGeneratePatient}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl font-semibold text-xs transition"
              title="Generate a simulated patient arrival"
            >
              <UserPlus className="w-3.5 h-3.5" /> + Auto Patient Arrival
            </button>

            <button
              onClick={handleAdvanceTime}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-xl font-semibold text-xs transition"
              title="Advance wait time clock to trigger dynamic escalation"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" /> Fast-Forward Wait Time (+10m)
            </button>

            <button
              onClick={handleRunRaceTest}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 rounded-xl font-semibold text-xs transition"
              title="Simulate twin doctors pulling at the exact same millisecond"
            >
              <Zap className="w-3.5 h-3.5" /> Race Test (2x Pull)
            </button>

          </div>

          <button
            onClick={() => setIsLogOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl font-mono text-xs transition"
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Logs ({concurrencyLogs.length + auditLogs.length})</span>
          </button>

        </div>
      </div>

      <AuditLogViewer isOpen={isLogOpen} onClose={() => setIsLogOpen(false)} />
    </>
  );
};
