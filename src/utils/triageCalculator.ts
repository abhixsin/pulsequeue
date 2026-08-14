import type { TriageCategory, Vitals } from '../types/hospital';

export interface TriageResult {
  category: TriageCategory;
  calculatedScore: number;
  isHighRisk: boolean;
  colorClass: string;
  badgeText: string;
  recommendedMaxWaitMin: number;
  reasoning: string[];
}

/**
 * Calculates ESI (Emergency Severity Index) and priority score (1-100+) based on vital signs & chief complaint.
 */
export function calculateTriage(
  chiefComplaint: string,
  vitals: Vitals,
  ageYears: number = 35
): TriageResult {
  const reasoning: string[] = [];
  let category: TriageCategory = 'NON_URGENT';
  let score = 20;
  let isHighRisk = false;
  let maxWait = 120;

  const complaintLower = chiefComplaint.toLowerCase();

  // 1. Level 1: Resuscitation / Immediate Life Threat
  const criticalKeywords = ['cardiac arrest', 'unresponsive', 'not breathing', 'severe anaphylaxis', 'gunshot', 'massive hemorrhage'];
  const isCriticalComplaint = criticalKeywords.some((kw) => complaintLower.includes(kw));
  const isCriticalVitals = 
    (vitals.oxygenSat !== undefined && vitals.oxygenSat < 88) ||
    (vitals.heartRate !== undefined && vitals.heartRate > 150) ||
    (vitals.systolicBP !== undefined && vitals.systolicBP < 70);

  if (isCriticalComplaint || isCriticalVitals) {
    category = 'IMMEDIATE';
    score = 100;
    isHighRisk = true;
    maxWait = 0;
    if (isCriticalComplaint) reasoning.push('Critical complaint indicates immediate life threat.');
    if (isCriticalVitals) reasoning.push('Severe vital sign collapse (Hypoxia / Severe shock).');
    return {
      category,
      calculatedScore: score,
      isHighRisk,
      colorClass: 'bg-red-500/20 text-red-400 border-red-500/50',
      badgeText: 'Category 1 - IMMEDIATE (Resuscitation)',
      recommendedMaxWaitMin: maxWait,
      reasoning,
    };
  }

  // 2. Level 2: Emergency / High Risk / Confusion / Severe Pain
  const emergencyKeywords = ['chest pain', 'stroke', 'shortness of breath', 'severe allergic', 'seizure', 'uncontrolled bleeding', 'suicidal'];
  const isEmergencyComplaint = emergencyKeywords.some((kw) => complaintLower.includes(kw));
  const isEmergencyVitals =
    (vitals.oxygenSat !== undefined && vitals.oxygenSat >= 88 && vitals.oxygenSat <= 92) ||
    (vitals.heartRate !== undefined && (vitals.heartRate > 125 || vitals.heartRate < 45)) ||
    (vitals.systolicBP !== undefined && (vitals.systolicBP > 190 || vitals.systolicBP < 85)) ||
    vitals.painScale >= 8;

  if (isEmergencyComplaint || isEmergencyVitals) {
    category = 'EMERGENCY';
    score = 80;
    isHighRisk = true;
    maxWait = 10;
    if (isEmergencyComplaint) reasoning.push('High-risk chief complaint (potential organ risk).');
    if (vitals.painScale >= 8) reasoning.push(`Severe pain reported (${vitals.painScale}/10).`);
    if (vitals.oxygenSat && vitals.oxygenSat <= 92) reasoning.push(`Moderate hypoxia (SpO2: ${vitals.oxygenSat}%).`);
    if (vitals.heartRate && (vitals.heartRate > 125 || vitals.heartRate < 45)) reasoning.push(`Abnormal heart rate (${vitals.heartRate} bpm).`);

    if (vitals.painScale >= 9) score += 5;
    return {
      category,
      calculatedScore: score,
      isHighRisk,
      colorClass: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
      badgeText: 'Category 2 - EMERGENCY (High Risk)',
      recommendedMaxWaitMin: maxWait,
      reasoning,
    };
  }

  // 3. Level 3: Urgent
  const urgentKeywords = ['abdominal pain', 'fracture', 'high fever', 'deep laceration', 'vomiting', 'fainting', 'head injury'];
  const isUrgentComplaint = urgentKeywords.some((kw) => complaintLower.includes(kw));
  const isFever = vitals.temperature !== undefined && vitals.temperature >= 38.5;

  if (isUrgentComplaint || isFever || vitals.painScale >= 5) {
    category = 'URGENT';
    score = 60;
    maxWait = 30;
    if (isUrgentComplaint) reasoning.push('Requires multiple diagnostic resources.');
    if (isFever) reasoning.push(`High fever detected (${vitals.temperature}°C).`);
    if (vitals.painScale >= 5) reasoning.push(`Moderate-high pain (${vitals.painScale}/10).`);

    if (ageYears > 65 || ageYears < 2) {
      score += 5;
      reasoning.push('Age extremity modifier applied (+5 score).');
    }

    return {
      category,
      calculatedScore: score,
      isHighRisk,
      colorClass: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      badgeText: 'Category 3 - URGENT (Multi-Resource)',
      recommendedMaxWaitMin: maxWait,
      reasoning,
    };
  }

  // 4. Level 4: Semi-Urgent
  const semiKeywords = ['sprain', 'minor cut', 'rash', 'earache', 'sore throat', 'back pain'];
  const isSemiComplaint = semiKeywords.some((kw) => complaintLower.includes(kw));

  if (isSemiComplaint || vitals.painScale >= 3) {
    category = 'SEMI_URGENT';
    score = 40;
    maxWait = 60;
    reasoning.push('Requires single simple medical resource.');
    return {
      category,
      calculatedScore: score,
      isHighRisk: false,
      colorClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
      badgeText: 'Category 4 - SEMI-URGENT',
      recommendedMaxWaitMin: maxWait,
      reasoning,
    };
  }

  // 5. Level 5: Non-Urgent
  reasoning.push('Routine non-urgent complaint.');
  return {
    category: 'NON_URGENT',
    calculatedScore: 20,
    isHighRisk: false,
    colorClass: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    badgeText: 'Category 5 - NON-URGENT (Routine)',
    recommendedMaxWaitMin: 120,
    reasoning,
  };
}

/**
 * Calculates current dynamic priority score taking into account elapsed waiting time.
 */
export function calculateDynamicPriorityScore(
  initialScore: number,
  checkInTimeString: string,
  escalationRatePerMinute: number = 0.8
): { currentScore: number; waitMinutes: number } {
  const checkIn = new Date(checkInTimeString).getTime();
  const now = Date.now();
  const waitMinutes = Math.max(0, Math.floor((now - checkIn) / (1000 * 60)));
  const scoreBoost = Math.floor(waitMinutes * escalationRatePerMinute);
  const currentScore = initialScore + scoreBoost;

  return { currentScore, waitMinutes };
}
