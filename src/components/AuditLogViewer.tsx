import React from 'react';
import { Terminal } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';

interface AuditLogViewerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuditLogViewer: React.FC<AuditLogViewerProps> = ({ isOpen, onClose }) => {
  const { auditLogs, concurrencyLogs } = useHospitalStore();
  const [tab, setTab] = React.useState<'AUDIT' | 'CONCURRENCY'>('CONCURRENCY');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel max-w-4xl w-full max-h-[85vh] rounded-2xl border border-slate-800 flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-lg">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">System Telemetry & Race Condition Audit Logs</h3>
              <p className="text-xs text-slate-400">HIPAA compliant activity log & sub-second Redis concurrency traces</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setTab('CONCURRENCY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === 'CONCURRENCY' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Redis Concurrency Logs ({concurrencyLogs.length})
            </button>

            <button 
              onClick={() => setTab('AUDIT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === 'AUDIT' ? 'bg-cyan-500 text-white font-bold' : 'bg-slate-800 text-slate-300'
              }`}
            >
              HIPAA Audit Trail ({auditLogs.length})
            </button>

            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white ml-2">
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto font-mono text-xs space-y-3 bg-slate-950/90">
          {tab === 'CONCURRENCY' ? (
            concurrencyLogs.length > 0 ? (
              concurrencyLogs.map((log) => (
                <div 
                  key={log.id}
                  className={`p-3 rounded-xl border ${
                    log.redisLuaResult === 'SUCCESS'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : log.redisLuaResult === 'LOCKED_BY_OTHER'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}
                >
                  <div className="flex justify-between items-center text-[11px] mb-1 opacity-80">
                    <span>{new Date(log.timestamp).toLocaleTimeString()} • Latency: {log.lockDurationMs}ms</span>
                    <span className="font-bold uppercase">{log.redisLuaResult}</span>
                  </div>
                  <p className="font-semibold text-xs">{log.message}</p>
                  <div className="text-[10px] mt-1 opacity-75">
                    Staff: {log.doctorName} ({log.roomNumber}) | Patient: {log.ticketNumber}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-slate-500 text-center py-8">No Redis concurrency logs recorded yet. Click 'PULL NEXT PATIENT' to trigger.</p>
            )
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>{new Date(log.timestamp).toLocaleTimeString()} • {log.userName || 'System'} ({log.userRole || 'SYSTEM'})</span>
                  <span className="text-cyan-400 font-bold">{log.action}</span>
                </div>
                <p className="text-slate-300 text-xs">{JSON.stringify(log.details)}</p>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};
