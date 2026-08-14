import React from 'react';
import { Database, X, Check, Copy } from 'lucide-react';

interface PrismaSchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrismaSchemaModal: React.FC<PrismaSchemaModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const schemaText = `datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  PATIENT
  RECEPTIONIST
  TRIAGE_NURSE
  DOCTOR
  ADMIN
}

enum TriageCategory {
  IMMEDIATE    // Category 1: Resuscitation (Score 100)
  EMERGENCY    // Category 2: Urgent / High Risk (Score 80)
  URGENT       // Category 3: Serious non-life-threatening (Score 60)
  SEMI_URGENT  // Category 4: Moderate severity (Score 40)
  NON_URGENT   // Category 5: Minor symptoms (Score 20)
}

enum QueueStatus {
  CHECKED_IN
  TRIAGED
  WAITING
  CALLED
  IN_CONSULTATION
  TESTS_PENDING
  COMPLETED
  NO_SHOW
  CANCELLED
}

model User {
  id            String         @id @default(uuid())
  email         String         @unique
  passwordHash  String
  fullName      String
  role          Role           @default(PATIENT)
  departmentId  String?
  department    Department?    @relation(fields: [departmentId], references: [id])
  sessionsServed QueueSession[] @relation("DoctorSessions")
  triageEvents   TriageEvent[]  @relation("EvaluatedBy")
  auditLogs      AuditLog[]
}

model Department {
  id          String      @id @default(uuid())
  name        String      @unique
  code        String      @unique
  queues      QueueItem[]
  users       User[]
}

model Patient {
  id               String         @id @default(uuid())
  mrn              String         @unique // Medical Record Number
  firstName        String
  lastName         String
  dob              DateTime
  gender           String
  phone            String
  triageEvents     TriageEvent[]
  queueItems       QueueItem[]
  queueSessions    QueueSession[]
}

model TriageEvent {
  id              String         @id @default(uuid())
  patientId       String
  patient         Patient        @relation(fields: [patientId], references: [id])
  evaluatedById   String
  evaluatedBy     User           @relation("EvaluatedBy", fields: [evaluatedById], references: [id])
  triageCategory  TriageCategory
  chiefComplaint  String
  systolicBP      Int?
  diastolicBP     Int?
  heartRate       Int?
  oxygenSat       Float?
  painScale       Int            @default(0)
  calculatedScore Int            // Base weight score
  isHighRisk      Boolean        @default(false)
  queueItem       QueueItem?
}

model QueueItem {
  id               String       @id @default(uuid())
  ticketNumber     String       @unique
  patientId        String
  patient          Patient      @relation(fields: [patientId], references: [id])
  triageEventId    String       @unique
  triageEvent      TriageEvent  @relation(fields: [triageEventId], references: [id])
  departmentId     String
  department       Department   @relation(fields: [departmentId], references: [id])
  
  status           QueueStatus  @default(WAITING)
  priorityScore    Int          // Dynamic Score: Initial + (WaitMins * EscalationRate)
  estimatedWaitMin Int
  version          Int          @default(1) // Optimistic concurrency version
  checkInTime      DateTime     @default(now())

  @@index([departmentId, status, priorityScore])
}

model AuditLog {
  id        String   @id @default(uuid())
  userId    String?
  action    String
  entity    String
  entityId  String
  details   String
  createdAt DateTime @default(now())
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(schemaText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel max-w-4xl w-full max-h-[85vh] rounded-2xl border border-slate-800 flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-lg">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-mono">prisma/schema.prisma</h3>
              <p className="text-xs text-slate-400">PostgreSQL Schema for Users, Triage, QueueItems & Version Control</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Schema'}
            </button>

            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Code Block */}
        <div className="p-6 overflow-y-auto font-mono text-xs text-cyan-300 bg-slate-950/90 leading-relaxed">
          <pre>{schemaText}</pre>
        </div>

      </div>
    </div>
  );
};
