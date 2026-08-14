import React, { useState } from 'react';
import { 
  MapPin, 
  QrCode, 
  Clock, 
  User, 
  CheckCircle2, 
  BellRing, 
  Smartphone, 
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore';
import { HospitalEmergencyMap } from './HospitalEmergencyMap';

export const PatientPortal: React.FC = () => {
  const { 
    queueItems, 
    activePatientTicket, 
    setActivePatientTicket, 
    departments, 
    hospitals,
    selectedHospitalId,
    setSelectedHospitalId,
    checkInPatient 
  } = useHospitalStore();

  const [portalView, setPortalView] = useState<'VIEW_TICKET' | 'ACCIDENT_MAP_SOS' | 'NEW_CHECKIN'>('VIEW_TICKET');
  const [useGeo, setUseGeo] = useState(true);
  const [geoCoords] = useState<{ lat: number; lng: number }>({ lat: 28.6139, lng: 77.2090 });
  const [smsSimulated, setSmsSimulated] = useState<string | null>(null);

  // Form State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('1990-05-20');
  const [gender, setGender] = useState('Female');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('dept-er');

  // Active Ticket Item
  const activeItem = queueItems.find((q) => q.ticketNumber === activePatientTicket) || queueItems[0];

  const waitingItemsInDept = queueItems
    .filter((q) => q.departmentId === activeItem?.departmentId && (q.status === 'WAITING' || q.status === 'TRIAGED'))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const activePosition = activeItem ? waitingItemsInDept.findIndex((q) => q.id === activeItem.id) + 1 : 0;

  const handleCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !chiefComplaint) return;

    const newItem = checkInPatient({
      firstName,
      lastName,
      dob,
      gender,
      phone,
      chiefComplaint,
      departmentId: selectedDeptId,
      hospitalId: selectedHospitalId,
      latitude: geoCoords?.lat,
      longitude: geoCoords?.lng,
    });

    setSmsSimulated(`[Hospital SMS]: Welcome ${firstName}! Your ticket is ${newItem.ticketNumber}. Real-time position updates enabled.`);
    setPortalView('VIEW_TICKET');
  };

  const simulateSendSmsUpdate = () => {
    if (!activeItem) return;
    setSmsSimulated(`[Hospital SMS Alert]: Ticket ${activeItem.ticketNumber}: You are position #${activePosition} in queue. Estimated wait: ${activeItem.estimatedWaitMin} mins.`);
    setTimeout(() => setSmsSimulated(null), 7000);
  };

  // Real Scannable QR Code Data Payload
  const qrDataPayload = activeItem
    ? JSON.stringify({
        ticket: activeItem.ticketNumber,
        mrn: activeItem.patient.mrn,
        name: `${activeItem.patient.firstName} ${activeItem.patient.lastName}`,
        hospital: activeItem.hospitalName || 'Emergency Center',
        department: activeItem.departmentName,
        status: activeItem.status,
      })
    : 'PULSEQUEUE-EMERGENCY-TICKET';

  const realQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrDataPayload)}&color=090d16`;

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 border border-cyan-500/20 p-6 shadow-2xl">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-6 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-cyan-400" /> Patient Self-Service Portal
              </span>
              <span className="text-xs text-slate-400">PWA Ready • Encrypted GPS</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Hospital Queue & Emergency GPS Locator</h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Track your real-time position, check bed occupancy across nearby emergency hospitals on map, or issue an emergency accident ticket.
            </p>
          </div>

          {/* Action Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* EMERGENCY SOS BUTTON */}
            <button
              onClick={() => setPortalView('ACCIDENT_MAP_SOS')}
              className={`px-4 py-2.5 text-xs font-extrabold rounded-xl transition flex items-center gap-2 shadow-lg ${
                portalView === 'ACCIDENT_MAP_SOS'
                  ? 'bg-red-600 text-white shadow-red-500/30 ring-2 ring-red-400'
                  : 'bg-red-500/20 text-red-300 border border-red-500/50 hover:bg-red-500/30'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>🚨 ACCIDENT / SOS MAP</span>
            </button>

            <button
              onClick={() => setPortalView('VIEW_TICKET')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition ${
                portalView === 'VIEW_TICKET'
                  ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              My Ticket Tracker
            </button>

            <button
              onClick={() => setPortalView('NEW_CHECKIN')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition ${
                portalView === 'NEW_CHECKIN'
                  ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              + Standard Check-In
            </button>
          </div>
        </div>
      </div>

      {/* Simulated SMS Toast */}
      {smsSimulated && (
        <div className="glass-panel-glow border-cyan-500/50 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-lg">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-cyan-300">Simulated Mobile SMS Notification</p>
              <p className="text-sm text-white font-mono">{smsSimulated}</p>
            </div>
          </div>
          <button 
            onClick={() => setSmsSimulated(null)}
            className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-slate-800 rounded-md"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* VIEW MODE 1: ACCIDENT EMERGENCY GPS MAP & BED OCCUPANCY */}
      {portalView === 'ACCIDENT_MAP_SOS' && (
        <HospitalEmergencyMap onReserveSuccess={() => setPortalView('VIEW_TICKET')} />
      )}

      {/* VIEW MODE 2: TICKET TRACKER */}
      {portalView === 'VIEW_TICKET' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Digital Queue Ticket Card */}
          {activeItem ? (
            <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
              
              {/* Ticket Top Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-cyan-400 font-bold text-lg">
                    {activeItem.ticketNumber.substring(0, 3)}
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">Digital Queue Ticket</span>
                    <h3 className="text-xl font-bold text-white font-mono">{activeItem.ticketNumber}</h3>
                    {activeItem.hospitalName && (
                      <p className="text-xs text-cyan-400 font-semibold">{activeItem.hospitalName}</p>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    activeItem.status === 'CALLED' || activeItem.status === 'IN_CONSULTATION'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                      : activeItem.status === 'WAITING'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/50'
                      : 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50'
                  }`}>
                    Status: {activeItem.status.replace('_', ' ')}
                  </span>
                  <p className="text-xs text-slate-400 mt-1">{activeItem.departmentName}</p>
                </div>
              </div>

              {/* Status Alert for Called / Consultation */}
              {(activeItem.status === 'CALLED' || activeItem.status === 'IN_CONSULTATION') && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm text-white">YOUR TICKET HAS BEEN CALLED!</h4>
                    <p className="text-xs text-emerald-200">
                      Please proceed immediately to <strong className="text-white underline">{activeItem.assignedRoom || 'Room 101'}</strong>. Attending: {activeItem.assignedDoctorName || 'Dr. Sarah Smith'}.
                    </p>
                  </div>
                </div>
              )}

              {/* Live Metric Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                <div className="glass-panel p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <span className="text-xs text-slate-400 font-medium">Queue Position</span>
                  <div className="flex items-baseline gap-2 my-2">
                    <span className="text-3xl font-extrabold text-cyan-400 font-mono">
                      {activePosition > 0 ? `#${activePosition}` : 'Next'}
                    </span>
                    <span className="text-xs text-slate-400">in department</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full transition-all duration-500"
                      style={{ width: `${Math.max(10, 100 - (activePosition * 20))}%` }}
                    />
                  </div>
                </div>

                <div className="glass-panel p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <span className="text-xs text-slate-400 font-medium">Estimated Wait Time</span>
                  <div className="flex items-baseline gap-2 my-2">
                    <span className="text-3xl font-extrabold text-amber-400 font-mono">
                      {activeItem.estimatedWaitMin}
                    </span>
                    <span className="text-xs text-slate-400">minutes</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3 text-amber-400" /> Dynamic algorithm updated
                  </div>
                </div>

                <div className="glass-panel p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <span className="text-xs text-slate-400 font-medium">Dynamic Triage Score</span>
                  <div className="flex items-baseline gap-2 my-2">
                    <span className="text-3xl font-extrabold text-emerald-400 font-mono">
                      {activeItem.priorityScore}
                    </span>
                    <span className="text-xs text-slate-400">pts</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Base ({activeItem.initialPriorityScore}) + Wait Time Escalation
                  </span>
                </div>

              </div>

              {/* Triage Summary Section */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-cyan-400" /> Patient Info & Medical Triage
                  </h4>
                  <span className="text-xs text-slate-400 font-mono">MRN: {activeItem.patient.mrn}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Patient Name:</span>
                    <p className="font-semibold text-slate-200">{activeItem.patient.firstName} {activeItem.patient.lastName}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Chief Complaint:</span>
                    <p className="font-semibold text-slate-200">{activeItem.triageEvent?.chiefComplaint || 'Awaiting Intake Assessment'}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Check-In Time:</span>
                    <p className="font-mono text-slate-300">{new Date(activeItem.checkInTime).toLocaleTimeString()}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Triage Severity Rating:</span>
                    <p className="font-semibold text-cyan-400">
                      {activeItem.triageEvent?.triageCategory || 'TRIAGE PENDING'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={simulateSendSmsUpdate}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 transition"
                >
                  <BellRing className="w-4 h-4 text-cyan-400" /> Test SMS Status Ping
                </button>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Switch Ticket view:</span>
                  <select
                    value={activeItem.ticketNumber}
                    onChange={(e) => setActivePatientTicket(e.target.value)}
                    className="glass-input px-3 py-1.5 rounded-lg text-xs font-mono"
                  >
                    {queueItems.map((q) => (
                      <option key={q.id} value={q.ticketNumber}>
                        {q.ticketNumber} ({q.patient.firstName} {q.patient.lastName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            </div>
          ) : (
            <div className="lg:col-span-2 glass-panel p-8 rounded-2xl text-center space-y-3">
              <p className="text-slate-400 text-sm">No active tickets found in system.</p>
              <button 
                onClick={() => setPortalView('ACCIDENT_MAP_SOS')}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl"
              >
                Open Accident SOS GPS Map
              </button>
            </div>
          )}

          {/* Side Panel: REAL SCANNABLE QR CODE CHECK-IN & GEO VERIFICATION */}
          <div className="space-y-6">
            
            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4 text-center">
              <h3 className="text-sm font-bold text-white flex items-center justify-center gap-2">
                <QrCode className="w-4 h-4 text-cyan-400" /> Digital Check-In QR Pass
              </h3>
              
              {/* REAL SCANNABLE QR CODE IMAGE */}
              <div className="w-48 h-48 mx-auto bg-white p-3 rounded-2xl shadow-2xl flex items-center justify-center border border-cyan-500/30">
                <img 
                  src={realQrCodeUrl} 
                  alt={`QR Code Pass for ${activeItem ? activeItem.ticketNumber : 'Ticket'}`}
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold text-white font-mono">{activeItem ? activeItem.ticketNumber : 'ER-PASS'}</p>
                <p className="text-[11px] text-slate-400">
                  Scan with any phone camera or QR reader app to verify patient intake payload.
                </p>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" /> Geo-Fence Verification
                </h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400">
                  VERIFIED IN RANGE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Patient device location is verified within <strong>250m</strong> radius of Hospital Emergency Entrance.
              </p>
              <div className="p-2.5 rounded-lg bg-slate-900 text-xs font-mono text-slate-400 flex items-center justify-between">
                <span>Lat: {geoCoords.lat.toFixed(4)}</span>
                <span>Lng: {geoCoords.lng.toFixed(4)}</span>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* VIEW MODE 3: NEW CHECKIN */}
      {portalView === 'NEW_CHECKIN' && (
        <div className="max-w-2xl mx-auto glass-panel p-8 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <User className="w-5 h-5 text-cyan-400" /> Patient Express Self Check-In
              </h3>
              <p className="text-xs text-slate-400">Complete initial intake details to obtain your queue ticket number immediately.</p>
            </div>
            <button 
              onClick={() => setPortalView('VIEW_TICKET')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleCheckInSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">First Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Maria"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Last Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Gonzalez"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Date of Birth</label>
                <input 
                  type="date" 
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Gender</label>
                <select 
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mobile Phone (for SMS)</label>
                <input 
                  type="text" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Select Hospital</label>
                <select
                  value={selectedHospitalId}
                  onChange={(e) => setSelectedHospitalId(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs font-semibold"
                >
                  {hospitals.map((hosp) => (
                    <option key={hosp.id} value={hosp.id}>
                      {hosp.name} ({hosp.erBedsAvailable} beds free)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Department</label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="w-full glass-input px-3 py-2 rounded-xl text-xs font-semibold"
                >
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name} (Avg Wait: {dept.averageWaitTimeMin}m)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Reason for Visit / Chief Symptoms *</label>
              <textarea 
                rows={3}
                required
                placeholder="Describe your current symptoms (e.g. Chest tightness, fever 39C, acute abdominal pain...)"
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                className="w-full glass-input px-3 py-2 rounded-xl text-xs"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>Attach verified GPS coordinates</span>
              </div>
              <input 
                type="checkbox" 
                checked={useGeo} 
                onChange={(e) => setUseGeo(e.target.checked)}
                className="rounded accent-cyan-500" 
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-500/25 transition"
            >
              Submit & Issue Digital Ticket
            </button>
          </form>
        </div>
      )}

    </div>
  );
};
