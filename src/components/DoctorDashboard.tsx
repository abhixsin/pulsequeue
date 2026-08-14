import React, { useState } from 'react';
import { 
  Stethoscope, 
  RefreshCw, 
  UserPlus
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';

export const DoctorDashboard: React.FC = () => {
  const { 
    doctorRooms, 
    activeDoctorRoom, 
    setActiveDoctorRoom, 
    queueItems, 
    queueSessions, 
    pullNextPatientAtomic, 
    completeConsultation
  } = useHospitalStore();

  const [isPulling, setIsPulling] = useState(false);

  const currentRoom = doctorRooms.find((r) => r.id === activeDoctorRoom) || doctorRooms[0];

  const activeSession = queueSessions.find(
    (s) => s.roomNumber === currentRoom.roomNumber && !s.endedAt
  );

  const activeQueueItem = queueItems.find(
    (q) => (q.status === 'CALLED' || q.status === 'IN_CONSULTATION') && q.assignedRoom === currentRoom.roomNumber
  );

  const [diagnosis, setDiagnosis] = useState('');
  const [prescriptions, setPrescriptions] = useState('');
  const [nextAction, setNextAction] = useState<'DISCHARGE' | 'LAB_TEST' | 'ADMIT' | 'SPECIALIST_REFERRAL'>('DISCHARGE');

  const handlePullNext = async () => {
    setIsPulling(true);
    await pullNextPatientAtomic(
      currentRoom.doctorId,
      currentRoom.doctorName,
      currentRoom.roomNumber
    );
    setIsPulling(false);
  };

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQueueItem || !activeSession) return;

    completeConsultation(
      activeQueueItem.id,
      activeSession.id,
      diagnosis,
      prescriptions,
      nextAction
    );

    setDiagnosis('');
    setPrescriptions('');
  };

  const waitingCountInDept = queueItems.filter(
    (q) => q.departmentId === currentRoom.departmentId && (q.status === 'WAITING' || q.status === 'TRIAGED')
  ).length;

  return (
    <div className="space-y-6">
      
      {/* Header & Doctor Room Selector */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 glass-panel p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center gap-1">
              <Stethoscope className="w-3.5 h-3.5" /> Doctor Clinical Workstation
            </span>
            <span className="text-xs text-slate-400 font-mono">Priority Triage Dispatch</span>
          </div>
          <h2 className="text-xl font-bold text-white">Consultation Room Management</h2>
        </div>

        {/* Room Switcher */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-400 font-medium">Assigned Workstation:</label>
          <select
            value={activeDoctorRoom}
            onChange={(e) => setActiveDoctorRoom(e.target.value)}
            className="glass-input px-3 py-2 rounded-xl text-xs font-bold font-mono"
          >
            {doctorRooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.roomNumber} — {room.doctorName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Call Next Patient Button & Room Status */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6 flex flex-col justify-between">
          
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white font-mono">{currentRoom.roomNumber}</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                activeQueueItem 
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              }`}>
                {activeQueueItem ? 'OCCUPIED' : 'READY FOR PATIENT'}
              </span>
            </div>

            <div className="text-xs space-y-2 text-slate-300">
              <div>
                <span className="text-slate-500">Attending Physician:</span>
                <p className="font-semibold text-white">{currentRoom.doctorName}</p>
              </div>
              <div>
                <span className="text-slate-500">Department Queue:</span>
                <p className="font-semibold text-cyan-400">{currentRoom.departmentName}</p>
              </div>
              <div>
                <span className="text-slate-500">Waiting Patients in Queue:</span>
                <p className="font-mono text-sm font-bold text-amber-400">{waitingCountInDept} patients</p>
              </div>
            </div>
          </div>

          {/* MAIN DOCTOR CALL ACTION BUTTON */}
          <div className="space-y-3 pt-4">
            <button
              onClick={handlePullNext}
              disabled={isPulling || waitingCountInDept === 0 || !!activeQueueItem}
              className={`w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-3 shadow-xl transition transform active:scale-95 ${
                activeQueueItem
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : waitingCountInDept === 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white shadow-emerald-500/25 font-extrabold'
              }`}
            >
              {isPulling ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" /> Calling Next Patient...
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 text-emerald-300" /> CALL NEXT PATIENT
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Automatically selects the highest priority triaged patient from department queue.
            </p>
          </div>

        </div>

        {/* Right 2 Columns: Active Patient Clinical Workstation */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
          {activeQueueItem ? (
            <div className="space-y-6">
              
              {/* Active Patient Card Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-mono font-bold text-lg">
                    {activeQueueItem.ticketNumber}
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">Current Patient in Consultation</span>
                    <h3 className="text-xl font-bold text-white">
                      {activeQueueItem.patient.firstName} {activeQueueItem.patient.lastName}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      MRN: {activeQueueItem.patient.mrn} • Gender: {activeQueueItem.patient.gender}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 text-xs font-bold rounded-full">
                    IN CONSULTATION
                  </span>
                  <p className="text-[11px] font-mono text-slate-400 mt-1">
                    Priority Score: {activeQueueItem.priorityScore} pts
                  </p>
                </div>
              </div>

              {/* Patient Vitals & Triage Summary */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Vital Signs & Intake Triage Summary
                </h4>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2 rounded-lg bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px]">Chief Complaint</span>
                    <span className="font-semibold text-white">{activeQueueItem.triageEvent?.chiefComplaint || 'N/A'}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/60 font-mono">
                    <span className="text-slate-400 block text-[10px]">Blood Pressure</span>
                    <span className="font-semibold text-cyan-400">
                      {activeQueueItem.triageEvent?.vitals?.systolicBP || '--'}/{activeQueueItem.triageEvent?.vitals?.diastolicBP || '--'} mmHg
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/60 font-mono">
                    <span className="text-slate-400 block text-[10px]">Heart Rate / SpO2</span>
                    <span className="font-semibold text-emerald-400">
                      {activeQueueItem.triageEvent?.vitals?.heartRate || '--'} bpm • {activeQueueItem.triageEvent?.vitals?.oxygenSat || '--'}%
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/60">
                    <span className="text-slate-400 block text-[10px]">Pain Level / Temp</span>
                    <span className="font-semibold text-amber-400">
                      Pain: {activeQueueItem.triageEvent?.vitals?.painScale || 0}/10 • {activeQueueItem.triageEvent?.vitals?.temperature || 37.0}°C
                    </span>
                  </div>
                </div>
              </div>

              {/* Consultation Notes & Discharge Form */}
              <form onSubmit={handleComplete} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Doctor Diagnosis & Clinical Assessment *</label>
                  <textarea 
                    rows={3}
                    required
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Enter clinical findings, ECG interpretations, or diagnosis notes..."
                    className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Prescriptions & Treatment Instructions</label>
                  <textarea 
                    rows={2}
                    value={prescriptions}
                    onChange={(e) => setPrescriptions(e.target.value)}
                    placeholder="e.g. Aspirin 300mg stat, IV Normal Saline 500ml, Follow up in 7 days..."
                    className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Next Action / Patient Disposition</label>
                    <select
                      value={nextAction}
                      onChange={(e) => setNextAction(e.target.value as any)}
                      className="w-full glass-input px-3 py-2 rounded-xl text-xs font-semibold"
                    >
                      <option value="DISCHARGE">Discharge Patient (Complete Session)</option>
                      <option value="LAB_TEST">Order Laboratory / X-Ray Tests</option>
                      <option value="ADMIT">Admit to Inpatient Hospital Ward</option>
                      <option value="SPECIALIST_REFERRAL">Refer to Medical Specialist</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
                    >
                      Complete Consultation & Release Room
                    </button>
                  </div>
                </div>
              </form>

            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">Room {currentRoom.roomNumber} is Currently Empty</p>
                <p className="text-xs text-slate-400">Click <strong>CALL NEXT PATIENT</strong> to call the highest priority triaged patient.</p>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
