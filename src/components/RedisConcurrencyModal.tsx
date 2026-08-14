import React, { useState } from 'react';
import { Zap, X, Copy, Check, ShieldCheck, Cpu } from 'lucide-react';
import { REDIS_LUA_SCRIPT_CODE } from '../utils/redisSim';

interface RedisConcurrencyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RedisConcurrencyModal: React.FC<RedisConcurrencyModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(REDIS_LUA_SCRIPT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel max-w-4xl w-full max-h-[88vh] rounded-2xl border border-slate-800 flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Redis Atomic Concurrency & Lock Architecture</h3>
              <p className="text-xs text-slate-400">Zero Race Conditions Strategy: Redis Sorted Sets (`ZSET`) + Distributed Locks (`SET NX EX`)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Lua Script'}
            </button>

            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          
          {/* Conceptual Architecture Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="font-bold text-amber-400 flex items-center gap-2">
                <Cpu className="w-4 h-4" /> 1. Single-Threaded Lua
              </div>
              <p className="text-slate-400">
                Redis executes Lua scripts atomically in a single event loop thread. No other command runs concurrently while the script evaluates.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="font-bold text-cyan-400 flex items-center gap-2">
                <Zap className="w-4 h-4" /> 2. ZPOPMIN Priority Pop
              </div>
              <p className="text-slate-400">
                Pops the patient with highest dynamic priority score from Redis Sorted Set `queue:dept:er` in O(log(N)+M) time.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="font-bold text-emerald-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> 3. Distributed Lock (NX EX)
              </div>
              <p className="text-slate-400">
                <code className="text-amber-300">SET lock:patient:patientId doctorId NX EX 30</code> creates an exclusive lock. If already locked, the patient is pushed back to ZSET.
              </p>
            </div>
          </div>

          {/* Code Viewer */}
          <div className="space-y-2">
            <span className="font-bold text-white text-xs uppercase tracking-wider">Redis Lua Script Source Code (`claim_next_patient.lua`)</span>
            <div className="p-5 rounded-xl bg-slate-950 font-mono text-xs text-amber-300 leading-relaxed overflow-x-auto border border-slate-800">
              <pre>{REDIS_LUA_SCRIPT_CODE}</pre>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
