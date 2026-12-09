export type SirenProfile =
  | 'code_blue'
  | 'telemetry_critical'
  | 'pager_burst'
  | 'emergency_escalator';

export type DifficultyLevel = 'intern' | 'senior' | 'fellow';

export type MedicalSpecialty =
  | 'all'
  | 'critical_care'
  | 'acid_base'
  | 'renal_fluids'
  | 'cardiology'
  | 'toxicology'
  | 'pediatrics_neuro';

export interface AlarmItem {
  id: string;
  time: string; // HH:mm 24-hour format
  label: string;
  enabled: boolean;
  days: number[]; // 0 = Sun ... 6 = Sat; empty = one-shot
  lastTriggeredDate?: string; // YYYY-MM-DD HH:mm guard against double-trigger in same minute
}

export interface AlarmSettings {
  sirenProfile: SirenProfile;
  maxVolume: number; // 0.3 to 1.0
  escalateOverSeconds: number; // 0 (instant max), 10, 20, 30
  problemsRequired: 0 | 1 | 2 | 3;
  difficulty: DifficultyLevel;
  specialty: MedicalSpecialty;
  nightVisionDim: boolean;
  allowHintAfterFailures: boolean;
}

export interface LabValue {
  name: string;
  value: string;
  unit?: string;
  flag?: 'H' | 'L' | 'C' | 'N';
}

export interface MedicalMathProblem {
  id: string;
  title: string;
  specialty: Exclude<MedicalSpecialty, 'all'>;
  difficulty: DifficultyLevel;
  vignette: string;
  labs: LabValue[];
  question: string;
  unit: string;
  roundingInstruction: string;
  answer: number;
  tolerance: number;
  formulaHint: string;
  solutionSteps: string[];
}

export interface ShiftLogEntry {
  id: string;
  alarmLabel: string;
  triggeredAt: string; // ISO string
  silencedAt: string; // ISO string
  secondsToSilence: number;
  problemsSolved: number;
  wrongAttempts: number;
  difficulty: DifficultyLevel;
  sirenProfile: SirenProfile;
}

export interface FormulaReferenceItem {
  id: string;
  name: string;
  specialty: Exclude<MedicalSpecialty, 'all'>;
  equation: string;
  variables: string;
  clinicalPearl: string;
}
