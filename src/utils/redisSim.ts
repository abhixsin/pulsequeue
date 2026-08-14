import type { QueueItem, ConcurrencyLog } from '../types/hospital';

export interface RedisClaimResult {
  success: boolean;
  claimedItem?: QueueItem;
  log: ConcurrencyLog;
}

const redisLocks = new Map<string, { doctorId: string; expiresAt: number }>();

export async function simulateRedisAtomicClaim(
  queueItems: QueueItem[],
  doctorId: string,
  doctorName: string,
  roomNumber: string,
  forceSimulateConflict: boolean = false
): Promise<RedisClaimResult> {
  const startTime = performance.now();
  const timestamp = new Date().toISOString();

  const waitingItems = queueItems
    .filter((item) => item.status === 'WAITING' || item.status === 'TRIAGED')
    .sort((a, b) => b.priorityScore - a.priorityScore);

  if (waitingItems.length === 0) {
    const lockDuration = Math.round(performance.now() - startTime);
    return {
      success: false,
      log: {
        id: `concurr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp,
        doctorId,
        doctorName,
        roomNumber,
        targetPatientId: 'N/A',
        ticketNumber: 'N/A',
        redisLuaResult: 'EMPTY_QUEUE',
        lockDurationMs: lockDuration,
        message: 'Redis ZSET is empty. No waiting patients in department queue.',
      },
    };
  }

  const topPatient = waitingItems[0];
  const lockKey = `lock:patient:${topPatient.patientId}`;
  const now = Date.now();

  const existingLock = redisLocks.get(lockKey);
  if (existingLock && existingLock.expiresAt > now && existingLock.doctorId !== doctorId) {
    const lockDuration = Math.round(performance.now() - startTime);
    return {
      success: false,
      log: {
        id: `concurr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp,
        doctorId,
        doctorName,
        roomNumber,
        targetPatientId: topPatient.patientId,
        ticketNumber: topPatient.ticketNumber,
        redisLuaResult: 'LOCKED_BY_OTHER',
        lockDurationMs: lockDuration,
        message: `[RACE CONDITION BLOCKED] Lock key '${lockKey}' is held by another staff member (${existingLock.doctorId}). Atomic claim aborted.`,
      },
    };
  }

  if (forceSimulateConflict) {
    const lockDuration = Math.round(performance.now() - startTime);
    return {
      success: false,
      log: {
        id: `concurr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp,
        doctorId,
        doctorName,
        roomNumber,
        targetPatientId: topPatient.patientId,
        ticketNumber: topPatient.ticketNumber,
        redisLuaResult: 'VERSION_MISMATCH',
        lockDurationMs: lockDuration,
        message: `[OPTIMISTIC LOCK FAIL] Postgres version mismatch for ${topPatient.ticketNumber} (Expected v${topPatient.version}, found modified). Transaction rolled back.`,
      },
    };
  }

  redisLocks.set(lockKey, { doctorId, expiresAt: now + 30000 });
  const lockDuration = Math.round(performance.now() - startTime) + 4;

  return {
    success: true,
    claimedItem: {
      ...topPatient,
      status: 'IN_CONSULTATION',
      assignedDoctorId: doctorId,
      assignedDoctorName: doctorName,
      assignedRoom: roomNumber,
      calledAt: timestamp,
      version: topPatient.version + 1,
    },
    log: {
      id: `concurr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp,
      doctorId,
      doctorName,
      roomNumber,
      targetPatientId: topPatient.patientId,
      ticketNumber: topPatient.ticketNumber,
      redisLuaResult: 'SUCCESS',
      lockDurationMs: lockDuration,
      message: `[ATOMIC CLAIM SUCCESS] Redis ZPOPMIN executed cleanly. Acquired key '${lockKey}'. Patient ${topPatient.ticketNumber} assigned to ${doctorName} (${roomNumber}).`,
    },
  };
}

export const REDIS_LUA_SCRIPT_CODE = `-- Atomic Patient Claim Script (claim_next_patient.lua)
-- Executed atomically in Redis single-threaded engine

local deptQueueKey = KEYS[1]  -- e.g., "queue:dept:er"
local lockPrefix   = KEYS[2]  -- e.g., "lock:patient:"
local doctorId     = ARGV[1]  -- e.g., "doc-402"
local roomNo       = ARGV[2]  -- e.g., "Room 104"
local timestamp    = ARGV[3]

-- 1. Atomic pop of highest priority score item from Sorted Set
local result = redis.call('ZPOPMIN', deptQueueKey, 1)
if #result == 0 then
    return cjson.encode({ status = "EMPTY", message = "No waiting patients" })
end

local patientId = result[1]
local priorityScore = result[2]

-- 2. Distributed Lock acquisition via SET ... NX EX 30
local lockKey = lockPrefix .. patientId
local lockAcquired = redis.call('SET', lockKey, doctorId, 'NX', 'EX', 30)

if not lockAcquired then
    -- Lock failed: push back patient to Redis ZSET
    redis.call('ZADD', deptQueueKey, priorityScore, patientId)
    return cjson.encode({ status = "LOCKED", patientId = patientId })
end

-- 3. Return payload for Database transaction & WebSocket broadcast
return cjson.encode({
    status = "SUCCESS",
    patientId = patientId,
    doctorId = doctorId,
    roomNo = roomNo,
    timestamp = timestamp
})`;
