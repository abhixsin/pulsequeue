import React, { useState } from 'react';
import { 
  Activity, 
  Heart, 
  Thermometer, 
  Gauge, 
  ShieldAlert, 
  Clock, 
  Edit3, 
  TrendingUp,
  X
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import type { QueueItem, Vitals, TriageCategory } from '../types/hospital';
import { calculateTriage } from '../utils/triageCalculator';
import type { TriageResult } from '../utils/triageCalculator';

export const TriageDashboard: React.FC = () => {
  const { 
    queueItems, 
    departments, 
    selectedDepartmentId, 
    setSelectedDepartmentId, 
    submitTriage, 
    overridePriorityScore 
  } = useHospitalStore();

  const [activeModalItem, setActiveModalItem] = useState<QueueItem | null>(null);
  const [overrideModalItem, setOverrideModalItem] = useState<QueueItem | null>(null);

  // Triage Form state
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [evaluatedByName] = useState('Nurse Clara Barton, RN');
  const [systolicBP, setSystolicBP] = useState<number | ''>(128);
  const [diastolicBP, setDiastolicBP] = useState<number | ''>(82);
  const [heartRate, setHeartRate] = useState<number | ''>(88);
  const [oxygenSat, setOxygenSat] = useState<number | ''>(97);
  const [temperature, setTemperature] = useState<number | ''>(37.2);
  const [painScale, setPainScale] = useState<number>(4);
  const [nurseNotes, setNurseNotes] = useState('');

  // Override state
  const [overrideScore, setOverrideScore] = useState<number>(90);
  const [overrideReason, setOverrideReason] = useState('');

  // Filter items for selected department
  const filteredQueue = queueItems
    .filter((q) => selectedDepartmentId === 'ALL' || q.departmentId === selectedDepartmentId)
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const openTriageModal = (item: QueueItem) => {
    setActiveModalItem(item);
    setChiefComplaint(item.triageEvent?.chiefComplaint || (item.patient.firstName ? `Evaluation for ${item.patient.firstName}` : ''));
    if (item.triageEvent?.vitals) {
      setSystolicBP(item.triageEvent.vitals.systolicBP || 120);
      setDiastolicBP(item.triageEvent.vitals.diastolicBP || 80);
      setHeartRate(item.triageEvent.vitals.heartRate || 80);
      setOxygenSat(item.triageEvent.vitals.oxygenSat || 98);
      setTemperature(item.triageEvent.vitals.temperature || 36.8);
      setPainScale(item.triageEvent.vitals.painScale || 0);
    }
  };

  const vitalsPreview: Vitals = {
    systolicBP: systolicBP !== '' ? Number(systolicBP) : undefined,
    diastolicBP: diastolicBP !== '' ? Number(diastolicBP) : undefined,
    heartRate: heartRate !== '' ? Number(heartRate) : undefined,
    oxygenSat: oxygenSat !== '' ? Number(oxygenSat) : undefined,
    temperature: temperature !== '' ? Number(temperature) : undefined,
    painScale,
  };

  const calculatedPreview: TriageResult = calculateTriage(chiefComplaint, vitalsPreview);

  const handleSaveTriage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalItem) return;

    submitTriage(
      activeModalItem.id,
      vitalsPreview,
      chiefComplaint,
      evaluatedByName,
      nurseNotes
    );

    setActiveModalItem(null);
  };

  const handleSaveOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideModalItem || !overrideReason) return;

    overridePriorityScore(
      overrideModalItem.id,
      overrideScore,
      overrideReason,
      evaluatedByName
    );

    setOverrideModalItem(null);
    setOverrideReason('');
  };

  const getCategoryBadgeClass = (cat?: TriageCategory) => {
    switch (cat) {
      case 'IMMEDIATE':
        return 'bg-red-500/20 text-red-400 border-red-500/50 animate-pulse';
      case 'EMERGENCY':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      case 'URGENT':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'SEMI_URGENT':
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
      default:
        return 'bg-slate-700/50 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Department Filter */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 glass-panel p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" /> Triage & Reception Intake Control
          </h2>
          <p className="text-xs text-slate-400">
            Manchester & ESI Triage algorithm execution, vital sign entry, and dynamic priority assignment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-400 font-medium">Department Filter:</label>
          <select
            value={selectedDepartmentId}
            onChange={(e) => setSelectedDepartmentId(e.target.value)}
            className="glass-input px-3 py-2 rounded-xl text-xs font-semibold"
          >
            <option value="ALL">All Departments ({queueItems.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Intake Queue Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" /> Live Priority Intake Queue ({filteredQueue.length} Active Patients)
          </h3>
          <span className="text-xs text-slate-400">Sorted by Dynamic Score (Highest First)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Patient MRN & Name</th>
                <th className="py-3 px-4">Chief Complaint</th>
                <th className="py-3 px-4">Triage Category</th>
                <th className="py-3 px-4 text-center">Dynamic Score</th>
                <th className="py-3 px-4">Wait Time</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredQueue.map((item) => {
                const isHighRisk = item.triageEvent?.isHighRisk;
                return (
                  <tr 
                    key={item.id}
                    className={`hover:bg-slate-800/50 transition ${
                      isHighRisk ? 'bg-red-500/5' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-400">
                      {item.ticketNumber}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">
                        {item.patient.firstName} {item.patient.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">{item.patient.mrn} • {item.patient.gender}</div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-300">
                      {item.triageEvent?.chiefComplaint || (
                        <span className="italic text-slate-500">Un-triaged self check-in</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {item.triageEvent ? (
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${getCategoryBadgeClass(item.triageEvent.triageCategory)}`}>
                          {item.triageEvent.triageCategory}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700">
                          Intake Pending
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1 font-mono font-bold text-sm text-emerald-400 px-2.5 py-0.5 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
                        <TrendingUp className="w-3 h-3 text-emerald-400" /> {item.priorityScore}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">Base: {item.initialPriorityScore}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-amber-300 font-semibold">{item.estimatedWaitMin}m est.</span>
                      <div className="text-[10px] text-slate-500">
                        {Math.floor((Date.now() - new Date(item.checkInTime).getTime()) / 60000)}m elapsed
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        item.status === 'CALLED' || item.status === 'IN_CONSULTATION'
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40'
                          : item.status === 'WAITING'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => openTriageModal(item)}
                        className="px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-lg font-semibold text-xs transition"
                      >
                        {item.triageEvent ? 'Re-Triage' : 'Perform Triage'}
                      </button>

                      <button
                        onClick={() => {
                          setOverrideModalItem(item);
                          setOverrideScore(item.priorityScore + 15);
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg font-medium text-xs transition"
                        title="Override Priority Score"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: PERFORM / EDIT TRIAGE VITAL INTAKE */}
      {activeModalItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-panel max-w-2xl w-full rounded-2xl border border-slate-800 p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" /> Triage Vital Signs & Assessment
                </h3>
                <p className="text-xs text-slate-400">
                  Patient: <strong className="text-white">{activeModalItem.patient.firstName} {activeModalItem.patient.lastName}</strong> ({activeModalItem.ticketNumber})
                </p>
              </div>
              <button onClick={() => setActiveModalItem(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTriage} className="space-y-5">
              
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Chief Complaint / Clinical Symptoms *</label>
                <input 
                  type="text"
                  required
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Chest pain radiating to left shoulder, SpO2 dropping..."
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              {/* Vital Signs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                
                <div className="glass-panel p-3 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" /> Blood Pressure
                  </span>
                  <div className="flex items-center gap-1">
                    <input 
                      type="number"
                      value={systolicBP}
                      onChange={(e) => setSystolicBP(e.target.value ? Number(e.target.value) : '')}
                      placeholder="120"
                      className="w-16 glass-input px-2 py-1 rounded text-xs font-mono text-center"
                    />
                    <span className="text-slate-500">/</span>
                    <input 
                      type="number"
                      value={diastolicBP}
                      onChange={(e) => setDiastolicBP(e.target.value ? Number(e.target.value) : '')}
                      placeholder="80"
                      className="w-16 glass-input px-2 py-1 rounded text-xs font-mono text-center"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 block">mmHg</span>
                </div>

                <div className="glass-panel p-3 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                    <Heart className="w-3.5 h-3.5 text-red-400" /> Heart Rate
                  </span>
                  <input 
                    type="number"
                    value={heartRate}
                    onChange={(e) => setHeartRate(e.target.value ? Number(e.target.value) : '')}
                    placeholder="80"
                    className="w-full glass-input px-2 py-1 rounded text-xs font-mono text-center"
                  />
                  <span className="text-[10px] text-slate-500 block">BPM</span>
                </div>

                <div className="glass-panel p-3 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" /> Oxygen Sat
                  </span>
                  <input 
                    type="number"
                    value={oxygenSat}
                    onChange={(e) => setOxygenSat(e.target.value ? Number(e.target.value) : '')}
                    placeholder="98"
                    className="w-full glass-input px-2 py-1 rounded text-xs font-mono text-center"
                  />
                  <span className="text-[10px] text-slate-500 block">% SpO2</span>
                </div>

                <div className="glass-panel p-3 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                    <Thermometer className="w-3.5 h-3.5 text-amber-400" /> Temp
                  </span>
                  <input 
                    type="number"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value ? Number(e.target.value) : '')}
                    placeholder="37.0"
                    className="w-full glass-input px-2 py-1 rounded text-xs font-mono text-center"
                  />
                  <span className="text-[10px] text-slate-500 block">°C</span>
                </div>

              </div>

              {/* Pain Scale Slider */}
              <div className="glass-panel p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-300">Pain Intensity Scale (0–10):</span>
                  <span className="font-mono font-bold text-amber-400 text-sm">{painScale} / 10</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="10"
                  value={painScale}
                  onChange={(e) => setPainScale(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>0 (No Pain)</span>
                  <span>5 (Moderate)</span>
                  <span>10 (Worst Pain Imaginable)</span>
                </div>
              </div>

              {/* Instant Real-Time Triage Calculator Feedback */}
              <div className={`p-4 rounded-xl border space-y-2 ${calculatedPreview.colorClass}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider">Automated Manchester / ESI Result</span>
                  <span className="font-mono font-extrabold text-sm">Score: {calculatedPreview.calculatedScore} pts</span>
                </div>
                <p className="text-xs font-bold">{calculatedPreview.badgeText}</p>
                <div className="text-xs space-y-1 pt-1 border-t border-white/10">
                  <span className="font-semibold text-slate-300">Algorithmic Reasoning:</span>
                  <ul className="list-disc list-inside text-[11px] space-y-0.5 opacity-90">
                    {calculatedPreview.reasoning.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nurse Clinical Notes</label>
                <textarea 
                  rows={2}
                  value={nurseNotes}
                  onChange={(e) => setNurseNotes(e.target.value)}
                  placeholder="Additional clinical observations, allergies, or isolation requirements..."
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModalItem(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-500/25"
                >
                  Confirm & Commit Triage Assessment
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: MANUAL PRIORITY OVERRIDE */}
      {overrideModalItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel max-w-md w-full rounded-2xl border border-slate-800 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" /> Manual Priority Score Override
              </h3>
              <button onClick={() => setOverrideModalItem(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <p className="text-xs text-slate-300">
                Override dynamic priority score for ticket <strong className="text-cyan-400">{overrideModalItem.ticketNumber}</strong>. Action will be logged to HIPAA Audit Trail.
              </p>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">New Adjusted Priority Score (1–150)</label>
                <input 
                  type="number"
                  required
                  min="1"
                  max="200"
                  value={overrideScore}
                  onChange={(e) => setOverrideScore(Number(e.target.value))}
                  className="w-full glass-input px-3 py-2 rounded-xl text-sm font-mono text-cyan-400 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mandatory Clinical Rationale *</label>
                <textarea 
                  rows={3}
                  required
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="State clinical rationale for priority escalation..."
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOverrideModalItem(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl"
                >
                  Log & Commit Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
