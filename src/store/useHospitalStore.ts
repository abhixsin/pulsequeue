import { create } from 'zustand';
import type { 
  UserRole, 
  QueueItem, 
  Department, 
  DoctorRoom, 
  AuditLog, 
  ConcurrencyLog, 
  Vitals,
  QueueSession,
  HospitalNode
} from '../types/hospital';
import { calculateTriage, calculateDynamicPriorityScore } from '../utils/triageCalculator';
import { simulateRedisAtomicClaim } from '../utils/redisSim';
import { sounds } from '../utils/soundEffects';
import { fetchRealOverpassHospitals } from '../utils/geoUtils';

interface HospitalState {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  selectedDepartmentId: string;
  setSelectedDepartmentId: (deptId: string) => void;

  selectedHospitalId: string;
  setSelectedHospitalId: (hospId: string) => void;
  hospitals: HospitalNode[];
  userCity: string;
  setUserCity: (city: string) => void;
  refreshHospitalsForLocation: (lat: number, lng: number, city?: string) => Promise<void>;

  activePatientTicket: string | null;
  setActivePatientTicket: (ticket: string | null) => void;
  activeDoctorRoom: string;
  setActiveDoctorRoom: (room: string) => void;

  departments: Department[];
  doctorRooms: DoctorRoom[];
  queueItems: QueueItem[];
  queueSessions: QueueSession[];
  auditLogs: AuditLog[];
  concurrencyLogs: ConcurrencyLog[];

  isSimulationActive: boolean;
  setSimulationActive: (active: boolean) => void;

  checkInPatient: (data: {
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
    phone: string;
    email?: string;
    chiefComplaint: string;
    departmentId: string;
    hospitalId?: string;
    latitude?: number;
    longitude?: number;
  }) => QueueItem;

  reserveEmergencyBedAndCheckIn: (data: {
    firstName: string;
    lastName: string;
    phone: string;
    hospitalId: string;
    accidentDetails: string;
    vitals?: Vitals;
  }) => QueueItem;

  submitTriage: (
    queueItemId: string,
    vitals: Vitals,
    chiefComplaint: string,
    evaluatedByName: string,
    notes?: string
  ) => void;

  overridePriorityScore: (
    queueItemId: string,
    newScore: number,
    reason: string,
    staffName: string
  ) => void;

  pullNextPatientAtomic: (
    doctorId: string,
    doctorName: string,
    roomNumber: string,
    forceConflict?: boolean
  ) => Promise<boolean>;

  completeConsultation: (
    queueItemId: string,
    sessionId: string,
    diagnosis: string,
    prescriptions: string,
    nextAction: 'DISCHARGE' | 'LAB_TEST' | 'ADMIT' | 'SPECIALIST_REFERRAL'
  ) => void;

  tickEscalation: () => void;
  generateRandomPatient: () => QueueItem;
  triggerRaceConditionTest: () => Promise<{ successCount: number; blockedCount: number }>;
}

const INITIAL_DEPARTMENTS: Department[] = [
  { id: 'dept-er', name: 'Emergency & Trauma (ER)', code: 'ER', description: 'Immediate life threats & urgent trauma care', activeDoctorsCount: 4, averageWaitTimeMin: 14 },
  { id: 'dept-cardio', name: 'Cardiology Center', code: 'CARD', description: 'Cardiac care, ECGs & chest pain evaluation', activeDoctorsCount: 2, averageWaitTimeMin: 22 },
  { id: 'dept-peds', name: 'Pediatrics Emergency', code: 'PED', description: 'Urgent infant, child & adolescent care', activeDoctorsCount: 3, averageWaitTimeMin: 18 },
  { id: 'dept-gen', name: 'General Medicine Intake', code: 'GEN', description: 'General consultations, triage & acute illness', activeDoctorsCount: 5, averageWaitTimeMin: 35 },
];

const INITIAL_ROOMS: DoctorRoom[] = [
  { id: 'room-101', roomNumber: 'ER Bay 101', doctorId: 'doc-smith', doctorName: 'Dr. Sarah Smith (ER Specialist)', departmentId: 'dept-er', departmentName: 'Emergency & Trauma (ER)', status: 'AVAILABLE' },
  { id: 'room-102', roomNumber: 'ER Bay 102', doctorId: 'doc-chen', doctorName: 'Dr. Michael Chen (Trauma Surgeon)', departmentId: 'dept-er', departmentName: 'Emergency & Trauma (ER)', status: 'AVAILABLE' },
  { id: 'room-201', roomNumber: 'Cardio Suite 201', doctorId: 'doc-patel', doctorName: 'Dr. Priya Patel (Cardiologist)', departmentId: 'dept-cardio', departmentName: 'Cardiology Center', status: 'AVAILABLE' },
  { id: 'room-301', roomNumber: 'Pediatric Room 301', doctorId: 'doc-williams', doctorName: 'Dr. David Williams (Pediatrician)', departmentId: 'dept-peds', departmentName: 'Pediatrics Emergency', status: 'AVAILABLE' },
];

const nowISO = () => new Date().toISOString();
const minsAgoISO = (mins: number) => new Date(Date.now() - mins * 60 * 1000).toISOString();

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: 'qi-101',
    ticketNumber: 'ER-101',
    patientId: 'pat-101',
    patient: {
      id: 'pat-101',
      mrn: 'MRN-90211',
      firstName: 'Robert',
      lastName: 'Vance',
      dob: '1968-04-12',
      gender: 'Male',
      phone: '+1 (555) 234-5678',
      email: 'robert.vance@example.com',
      createdAt: minsAgoISO(45),
    },
    triageEvent: {
      id: 'te-101',
      patientId: 'pat-101',
      evaluatedById: 'nurse-1',
      evaluatedByName: 'Nurse Clara Barton',
      triageCategory: 'EMERGENCY',
      chiefComplaint: 'Acute substernal chest pain radiating to left arm',
      vitals: { systolicBP: 165, diastolicBP: 98, heartRate: 115, oxygenSat: 93, painScale: 9, temperature: 37.1 },
      calculatedScore: 85,
      isHighRisk: true,
      notes: 'ECG requested immediately. ST elevation suspected.',
      createdAt: minsAgoISO(40),
    },
    departmentId: 'dept-er',
    departmentName: 'Emergency & Trauma (ER)',
    hospitalName: 'Emergency Medical Center',
    status: 'WAITING',
    priorityScore: 117,
    initialPriorityScore: 85,
    estimatedWaitMin: 4,
    version: 1,
    checkInTime: minsAgoISO(40),
    triagedAt: minsAgoISO(38),
  },
  {
    id: 'qi-102',
    ticketNumber: 'CARD-204',
    patientId: 'pat-102',
    patient: {
      id: 'pat-102',
      mrn: 'MRN-88432',
      firstName: 'Elena',
      lastName: 'Rostova',
      dob: '1982-11-03',
      gender: 'Female',
      phone: '+1 (555) 987-6543',
      createdAt: minsAgoISO(25),
    },
    triageEvent: {
      id: 'te-102',
      patientId: 'pat-102',
      evaluatedById: 'nurse-1',
      evaluatedByName: 'Nurse Clara Barton',
      triageCategory: 'URGENT',
      chiefComplaint: 'Palpitations and shortness of breath upon exertion',
      vitals: { systolicBP: 138, diastolicBP: 86, heartRate: 102, oxygenSat: 96, painScale: 4, temperature: 36.8 },
      calculatedScore: 65,
      isHighRisk: false,
      notes: 'History of arrhythmia.',
      createdAt: minsAgoISO(22),
    },
    departmentId: 'dept-cardio',
    departmentName: 'Cardiology Center',
    hospitalName: 'Cardiac Care Unit',
    status: 'WAITING',
    priorityScore: 82,
    initialPriorityScore: 65,
    estimatedWaitMin: 12,
    version: 1,
    checkInTime: minsAgoISO(22),
    triagedAt: minsAgoISO(20),
  },
];

export const useHospitalStore = create<HospitalState>((set, get) => ({
  currentRole: 'PATIENT',
  setCurrentRole: (role) => set({ currentRole: role }),
  selectedDepartmentId: 'dept-er',
  setSelectedDepartmentId: (deptId) => set({ selectedDepartmentId: deptId }),

  selectedHospitalId: 'osm-1',
  setSelectedHospitalId: (hospId) => set({ selectedHospitalId: hospId }),
  hospitals: [],
  userCity: 'Detecting Location...',
  setUserCity: (city) => set({ userCity: city }),

  refreshHospitalsForLocation: async (lat, lng, city = 'Local Area') => {
    const newHospitals = await fetchRealOverpassHospitals(lat, lng);
    set({
      hospitals: newHospitals,
      userCity: city,
      selectedHospitalId: newHospitals[0] ? newHospitals[0].id : '',
    });
  },

  activePatientTicket: 'ER-101',
  setActivePatientTicket: (ticket) => set({ activePatientTicket: ticket }),
  activeDoctorRoom: 'room-101',
  setActiveDoctorRoom: (room) => set({ activeDoctorRoom: room }),

  departments: INITIAL_DEPARTMENTS,
  doctorRooms: INITIAL_ROOMS,
  queueItems: INITIAL_QUEUE,
  queueSessions: [],
  auditLogs: [
    {
      id: 'audit-1',
      timestamp: minsAgoISO(40),
      userId: 'nurse-1',
      userName: 'Nurse Clara Barton',
      userRole: 'TRIAGE_NURSE',
      action: 'PATIENT_TRIAGED',
      entity: 'QueueItem',
      entityId: 'qi-101',
      details: { ticket: 'ER-101', score: 85, category: 'EMERGENCY' },
    },
  ],
  concurrencyLogs: [],

  isSimulationActive: true,
  setSimulationActive: (active) => set({ isSimulationActive: active }),

  checkInPatient: (data) => {
    const state = get();
    const dept = state.departments.find((d) => d.id === data.departmentId) || state.departments[0];
    const hosp = state.hospitals.find((h) => h.id === data.hospitalId) || state.hospitals[0] || { name: 'Emergency Medical Center' };

    const ticketSeq = Math.floor(100 + Math.random() * 900);
    const ticketNumber = `${dept.code}-${ticketSeq}`;
    const patientId = `pat-${Date.now()}`;
    const queueItemId = `qi-${Date.now()}`;
    const checkInTime = nowISO();

    const newPatient = {
      id: patientId,
      mrn: `MRN-${Math.floor(10000 + Math.random() * 90000)}`,
      firstName: data.firstName,
      lastName: data.lastName,
      dob: data.dob,
      gender: data.gender,
      phone: data.phone,
      email: data.email,
      latitude: data.latitude,
      longitude: data.longitude,
      createdAt: checkInTime,
    };

    const newQueueItem: QueueItem = {
      id: queueItemId,
      ticketNumber,
      patientId,
      patient: newPatient,
      departmentId: dept.id,
      departmentName: dept.name,
      hospitalName: hosp.name,
      status: 'CHECKED_IN',
      priorityScore: 20,
      initialPriorityScore: 20,
      estimatedWaitMin: dept.averageWaitTimeMin,
      version: 1,
      checkInTime,
    };

    const newAuditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: checkInTime,
      userName: `${data.firstName} ${data.lastName}`,
      userRole: 'PATIENT',
      action: 'PATIENT_CHECKED_IN',
      entity: 'QueueItem',
      entityId: queueItemId,
      details: { ticketNumber, department: dept.name, hospital: hosp.name, complaint: data.chiefComplaint },
    };

    set((s) => ({
      queueItems: [newQueueItem, ...s.queueItems],
      activePatientTicket: ticketNumber,
      auditLogs: [newAuditLog, ...s.auditLogs],
    }));

    sounds.playSuccessChime();
    sounds.triggerConfetti();
    return newQueueItem;
  },

  reserveEmergencyBedAndCheckIn: (data) => {
    const state = get();
    const hosp = state.hospitals.find((h) => h.id === data.hospitalId) || state.hospitals[0] || { id: 'hosp-1', name: 'Emergency Medical Center', distanceKm: 1.2, erBedsAvailable: 5 };
    const dept = state.departments.find((d) => d.id === 'dept-er') || state.departments[0];

    const ticketNumber = `SOS-${Math.floor(100 + Math.random() * 900)}`;
    const patientId = `pat-sos-${Date.now()}`;
    const queueItemId = `qi-sos-${Date.now()}`;
    const checkInTime = nowISO();

    const updatedHospitals = state.hospitals.map((h) => {
      if (h.id === hosp.id) {
        const newAvail = Math.max(0, h.erBedsAvailable - 1);
        return {
          ...h,
          erBedsAvailable: newAvail,
          status: newAvail <= 2 ? ('NEAR_CAPACITY' as const) : newAvail <= 5 ? ('MODERATE' as const) : ('HIGH_AVAILABILITY' as const),
        };
      }
      return h;
    });

    const newPatient = {
      id: patientId,
      mrn: `MRN-SOS-${Math.floor(10000 + Math.random() * 90000)}`,
      firstName: data.firstName,
      lastName: data.lastName,
      dob: '1992-08-14',
      gender: 'Unspecified',
      phone: data.phone,
      createdAt: checkInTime,
    };

    const triageEvent = {
      id: `te-sos-${Date.now()}`,
      patientId,
      evaluatedById: 'gps-sos-engine',
      evaluatedByName: 'GPS Emergency SOS Auto-Triage',
      triageCategory: 'IMMEDIATE' as const,
      chiefComplaint: `[CRITICAL ACCIDENT SOS]: ${data.accidentDetails}`,
      vitals: data.vitals || { painScale: 9, oxygenSat: 91, heartRate: 128 },
      calculatedScore: 98,
      isHighRisk: true,
      notes: `Bed reserved at ${hosp.name}. Hospital notified of inbound ETA (${hosp.distanceKm || 1.2} km).`,
      createdAt: checkInTime,
    };

    const newQueueItem: QueueItem = {
      id: queueItemId,
      ticketNumber,
      patientId,
      patient: newPatient,
      triageEvent,
      departmentId: dept.id,
      departmentName: dept.name,
      hospitalName: hosp.name,
      status: 'WAITING',
      priorityScore: 98,
      initialPriorityScore: 98,
      estimatedWaitMin: 2,
      version: 1,
      checkInTime,
      triagedAt: checkInTime,
    };

    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: checkInTime,
      userName: `${data.firstName} ${data.lastName}`,
      userRole: 'PATIENT',
      action: 'ACCIDENT_SOS_BED_RESERVED',
      entity: 'QueueItem',
      entityId: queueItemId,
      details: { ticketNumber, hospital: hosp.name, accidentDetails: data.accidentDetails },
    };

    set({
      hospitals: updatedHospitals,
      queueItems: [newQueueItem, ...state.queueItems],
      activePatientTicket: ticketNumber,
      auditLogs: [auditLog, ...state.auditLogs],
    });

    sounds.playEmergencyAlert();
    sounds.triggerConfetti();
    sounds.speakHospitalAnnouncement(ticketNumber, 'Emergency Room Intake');
    return newQueueItem;
  },

  submitTriage: (queueItemId, vitals, chiefComplaint, evaluatedByName, notes) => {
    const state = get();
    const item = state.queueItems.find((q) => q.id === queueItemId);
    if (!item) return;

    const age = item.patient.dob ? new Date().getFullYear() - new Date(item.patient.dob).getFullYear() : 35;
    const triageRes = calculateTriage(chiefComplaint, vitals, age);

    const triageEvent = {
      id: `te-${Date.now()}`,
      patientId: item.patientId,
      evaluatedById: 'staff-nurse',
      evaluatedByName,
      triageCategory: triageRes.category,
      chiefComplaint,
      vitals,
      calculatedScore: triageRes.calculatedScore,
      isHighRisk: triageRes.isHighRisk,
      notes,
      createdAt: nowISO(),
    };

    const { currentScore } = calculateDynamicPriorityScore(triageRes.calculatedScore, item.checkInTime);

    const updatedQueueItems = state.queueItems.map((q) => {
      if (q.id === queueItemId) {
        return {
          ...q,
          status: 'WAITING' as const,
          triageEvent,
          priorityScore: currentScore,
          initialPriorityScore: triageRes.calculatedScore,
          triagedAt: nowISO(),
          estimatedWaitMin: Math.max(3, triageRes.recommendedMaxWaitMin),
        };
      }
      return q;
    });

    const auditLog: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: nowISO(),
      userName: evaluatedByName,
      userRole: 'TRIAGE_NURSE',
      action: 'PATIENT_TRIAGED',
      entity: 'QueueItem',
      entityId: queueItemId,
      details: { ticket: item.ticketNumber, score: currentScore, category: triageRes.category },
    };

    set({
      queueItems: updatedQueueItems,
      auditLogs: [auditLog, ...state.auditLogs],
    });

    if (triageRes.isHighRisk) {
      sounds.playEmergencyAlert();
    } else {
      sounds.playSuccessChime();
    }
  },

  overridePriorityScore: (queueItemId, newScore, reason, staffName) => {
    const state = get();
    const updated = state.queueItems.map((q) => {
      if (q.id === queueItemId) {
        return {
          ...q,
          priorityScore: newScore,
          version: q.version + 1,
        };
      }
      return q;
    });

    const log: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: nowISO(),
      userName: staffName,
      userRole: 'TRIAGE_NURSE',
      action: 'PRIORITY_OVERRIDDEN',
      entity: 'QueueItem',
      entityId: queueItemId,
      details: { newScore, reason },
    };

    set({ queueItems: updated, auditLogs: [log, ...state.auditLogs] });
  },

  pullNextPatientAtomic: async (doctorId, doctorName, roomNumber, forceConflict = false) => {
    const state = get();
    const res = await simulateRedisAtomicClaim(
      state.queueItems,
      doctorId,
      doctorName,
      roomNumber,
      forceConflict
    );

    if (res.success && res.claimedItem) {
      const claimed = res.claimedItem;
      const updatedQueue = state.queueItems.map((q) => (q.id === claimed.id ? claimed : q));

      const newSession: QueueSession = {
        id: `sess-${Date.now()}`,
        queueItemId: claimed.id,
        doctorId,
        doctorName,
        patientId: claimed.patientId,
        patientName: `${claimed.patient.firstName} ${claimed.patient.lastName}`,
        roomNumber,
        startedAt: nowISO(),
      };

      const audit: AuditLog = {
        id: `audit-${Date.now()}`,
        timestamp: nowISO(),
        userName: doctorName,
        userRole: 'DOCTOR',
        action: 'ATOMIC_PATIENT_PULLED',
        entity: 'QueueSession',
        entityId: newSession.id,
        details: { ticket: claimed.ticketNumber, roomNumber },
      };

      set({
        queueItems: updatedQueue,
        queueSessions: [newSession, ...state.queueSessions],
        auditLogs: [audit, ...state.auditLogs],
        concurrencyLogs: [res.log, ...state.concurrencyLogs],
      });

      sounds.playQueueCallChime();
      sounds.speakHospitalAnnouncement(claimed.ticketNumber, roomNumber);
      return true;
    } else {
      set({
        concurrencyLogs: [res.log, ...state.concurrencyLogs],
      });
      sounds.playEmergencyAlert();
      return false;
    }
  },

  completeConsultation: (queueItemId, sessionId, diagnosis, prescriptions, nextAction) => {
    const state = get();
    const statusMap = {
      DISCHARGE: 'COMPLETED' as const,
      LAB_TEST: 'TESTS_PENDING' as const,
      ADMIT: 'COMPLETED' as const,
      SPECIALIST_REFERRAL: 'COMPLETED' as const,
    };

    const finalStatus = statusMap[nextAction] || 'COMPLETED';

    const updatedQueue = state.queueItems.map((q) => {
      if (q.id === queueItemId) {
        return {
          ...q,
          status: finalStatus,
          completedAt: nowISO(),
        };
      }
      return q;
    });

    const updatedSessions = state.queueSessions.map((s) => {
      if (s.id === sessionId) {
        return {
          ...s,
          endedAt: nowISO(),
          diagnosis,
          prescriptions,
          nextAction,
        };
      }
      return s;
    });

    const log: AuditLog = {
      id: `audit-${Date.now()}`,
      timestamp: nowISO(),
      userName: 'Attending Physician',
      userRole: 'DOCTOR',
      action: 'CONSULTATION_COMPLETED',
      entity: 'QueueSession',
      entityId: sessionId,
      details: { nextAction, diagnosis },
    };

    set({
      queueItems: updatedQueue,
      queueSessions: updatedSessions,
      auditLogs: [log, ...state.auditLogs],
    });

    sounds.playSuccessChime();
    sounds.triggerConfetti();
  },

  tickEscalation: () => {
    const state = get();
    const updated = state.queueItems.map((q) => {
      if (q.status === 'WAITING' || q.status === 'TRIAGED') {
        const { currentScore } = calculateDynamicPriorityScore(
          q.initialPriorityScore,
          q.checkInTime
        );
        return {
          ...q,
          priorityScore: currentScore,
          estimatedWaitMin: Math.max(1, Math.floor(q.estimatedWaitMin - 1)),
        };
      }
      return q;
    });

    set({ queueItems: updated });
  },

  generateRandomPatient: () => {
    const state = get();
    const firstNames = ['Marcus', 'Aaliyah', 'Dmitri', 'Chloe', 'Zaid', 'Sophia', 'Brandon', 'Hannah'];
    const lastNames = ['Sterling', 'Kim', 'O\'Connor', 'Patel', 'Al-Mansoor', 'Chen', 'Novak'];
    const complaints = [
      'Sudden onset dizziness and double vision',
      'Severe abdominal pain in lower right quadrant',
      'High fever and productive cough for 3 days',
      'Laceration on right forearm from glass',
      'Sharp pain in left knee after fall',
      'Allergic reaction with facial swelling',
    ];

    const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
    const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
    const complaint = complaints[Math.floor(Math.random() * complaints.length)];
    const dept = state.departments[Math.floor(Math.random() * state.departments.length)];
    const hosp = state.hospitals[Math.floor(Math.random() * state.hospitals.length)] || { id: 'hosp-1', name: 'Emergency Medical Center' };

    const item = get().checkInPatient({
      firstName: fn,
      lastName: ln,
      dob: `${1960 + Math.floor(Math.random() * 45)}-0${1 + Math.floor(Math.random() * 8)}-15`,
      gender: Math.random() > 0.5 ? 'Male' : 'Female',
      phone: `+1 (555) ${Math.floor(100 + Math.random() * 899)}-${Math.floor(1000 + Math.random() * 8999)}`,
      chiefComplaint: complaint,
      departmentId: dept.id,
      hospitalId: hosp.id,
    });

    setTimeout(() => {
      const vitals: Vitals = {
        systolicBP: 120 + Math.floor(Math.random() * 50),
        diastolicBP: 75 + Math.floor(Math.random() * 25),
        heartRate: 70 + Math.floor(Math.random() * 50),
        oxygenSat: 92 + Math.floor(Math.random() * 7),
        painScale: Math.floor(Math.random() * 10),
        temperature: 36.6 + parseFloat((Math.random() * 2.5).toFixed(1)),
      };
      get().submitTriage(item.id, vitals, complaint, 'Automated Triage AI Engine');
    }, 1200);

    return item;
  },

  triggerRaceConditionTest: async () => {
    const state = get();
    const roomA = state.doctorRooms[0];
    const roomB = state.doctorRooms[1];

    const [resA, resB] = await Promise.all([
      simulateRedisAtomicClaim(state.queueItems, roomA.doctorId, roomA.doctorName, roomA.roomNumber, false),
      simulateRedisAtomicClaim(state.queueItems, roomB.doctorId, roomB.doctorName, roomB.roomNumber, false),
    ]);

    let successCount = 0;
    let blockedCount = 0;

    const newLogs: ConcurrencyLog[] = [resA.log, resB.log];

    if (resA.success && resA.claimedItem) {
      successCount++;
    } else {
      blockedCount++;
    }

    if (resB.success && resB.claimedItem) {
      successCount++;
    } else {
      blockedCount++;
    }

    const winner = resA.success ? resA.claimedItem : resB.success ? resB.claimedItem : null;

    if (winner) {
      const updatedQueue = state.queueItems.map((q) => (q.id === winner.id ? winner : q));
      set((s) => ({
        queueItems: updatedQueue,
        concurrencyLogs: [...newLogs, ...s.concurrencyLogs],
      }));
    } else {
      set((s) => ({
        concurrencyLogs: [...newLogs, ...s.concurrencyLogs],
      }));
    }

    return { successCount, blockedCount };
  },
}));
