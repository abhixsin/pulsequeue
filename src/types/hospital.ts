export type UserRole = 'PATIENT' | 'RECEPTIONIST' | 'TRIAGE_NURSE' | 'DOCTOR' | 'ADMIN';

export type TriageCategory = 'IMMEDIATE' | 'EMERGENCY' | 'URGENT' | 'SEMI_URGENT' | 'NON_URGENT';

export type QueueStatus = 
  | 'CHECKED_IN'
  | 'TRIAGED'
  | 'WAITING'
  | 'CALLED'
  | 'IN_CONSULTATION'
  | 'TESTS_PENDING'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED';

export interface Vitals {
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
  oxygenSat?: number;
  temperature?: number;
  painScale: number; // 0 - 10
}

export interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  phone: string;
  email?: string;
  emergencyContact?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export interface HospitalNode {
  id: string;
  name: string;
  code: string;
  address: string;
  traumaLevel: 'Level 1 Trauma' | 'Level 2 Trauma' | 'Level 3 Community';
  phone: string;
  erBedsTotal: number;
  erBedsAvailable: number;
  icuBedsTotal: number;
  icuBedsAvailable: number;
  avgWaitTimeMin: number;
  distanceKm: number;
  latitude: number;
  longitude: number;
  status: 'HIGH_AVAILABILITY' | 'MODERATE' | 'NEAR_CAPACITY';
}

export interface TriageEvent {
  id: string;
  patientId: string;
  evaluatedById: string;
  evaluatedByName: string;
  triageCategory: TriageCategory;
  chiefComplaint: string;
  vitals: Vitals;
  calculatedScore: number;
  isHighRisk: boolean;
  notes?: string;
  createdAt: string;
}

export interface QueueItem {
  id: string;
  ticketNumber: string;
  patientId: string;
  patient: Patient;
  triageEvent?: TriageEvent;
  departmentId: string;
  departmentName: string;
  hospitalName?: string;
  status: QueueStatus;
  priorityScore: number;
  initialPriorityScore: number;
  estimatedWaitMin: number;
  version: number;
  checkInTime: string;
  triagedAt?: string;
  calledAt?: string;
  completedAt?: string;
  assignedDoctorId?: string;
  assignedDoctorName?: string;
  assignedRoom?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  activeDoctorsCount: number;
  averageWaitTimeMin: number;
}

export interface DoctorRoom {
  id: string;
  roomNumber: string;
  doctorId: string;
  doctorName: string;
  departmentId: string;
  departmentName: string;
  currentPatientId?: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'ON_BREAK';
}

export interface QueueSession {
  id: string;
  queueItemId: string;
  doctorId: string;
  doctorName: string;
  patientId: string;
  patientName: string;
  roomNumber: string;
  startedAt: string;
  endedAt?: string;
  diagnosis?: string;
  prescriptions?: string;
  nextAction?: 'DISCHARGE' | 'LAB_TEST' | 'ADMIT' | 'SPECIALIST_REFERRAL';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId?: string;
  userName?: string;
  userRole?: UserRole;
  action: string;
  entity: string;
  entityId: string;
  details: Record<string, unknown>;
}

export interface ConcurrencyLog {
  id: string;
  timestamp: string;
  doctorId: string;
  doctorName: string;
  roomNumber: string;
  targetPatientId: string;
  ticketNumber: string;
  redisLuaResult: 'SUCCESS' | 'LOCKED_BY_OTHER' | 'EMPTY_QUEUE' | 'VERSION_MISMATCH';
  lockDurationMs: number;
  message: string;
}
