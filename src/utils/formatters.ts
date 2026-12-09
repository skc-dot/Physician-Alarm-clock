import {
  AlarmItem,
  DifficultyLevel,
  MedicalSpecialty,
  SirenProfile,
} from '../types/alarm';

export const SIREN_PROFILES: Array<{
  id: SirenProfile;
  name: string;
  description: string;
}> = [
  {
    id: 'code_blue',
    name: 'Code Blue Klaxon',
    description: 'Dual-tone sawtooth & square hospital emergency sweep',
  },
  {
    id: 'telemetry_critical',
    name: 'ICU Telemetry Critical',
    description: 'High-priority 5-pulse cardiac monitor harmonic cadence',
  },
  {
    id: 'pager_burst',
    name: 'Resident Pager Burst',
    description: 'Piercing 2.4–3.1 kHz rapid beeper escalation',
  },
  {
    id: 'emergency_escalator',
    name: 'Air-Raid Brass Siren',
    description: 'Continuous FM-modulated high-output siren',
  },
];

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  intern: 'Intern (PGY-1)',
  senior: 'Senior (PGY-2/3)',
  fellow: 'ICU / Fellow',
};

export const SPECIALTY_LABELS: Record<MedicalSpecialty, string> = {
  all: 'All Clinical Domains',
  critical_care: 'Critical Care & Pressors',
  acid_base: 'Acid-Base & Electrolytes',
  renal_fluids: 'Renal & Fluids',
  cardiology: 'Cardiology & Pulmonary',
  toxicology: 'Toxicology & Osmolality',
  pediatrics_neuro: 'Pediatrics & Neuro ICU',
};

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatTimeParts(date: Date): {
  hours: string;
  minutes: string;
  seconds: string;
  dateLine: string;
} {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const dateLine = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return {hours, minutes, seconds, dateLine};
}

export function formatScheduleDays(days: number[]): string {
  if (days.length === 0) return 'Once';
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort((a, b) => a - b);
  if (JSON.stringify(sorted) === JSON.stringify([1, 2, 3, 4, 5])) return 'Weekdays';
  if (JSON.stringify(sorted) === JSON.stringify([0, 6])) return 'Weekends';
  return sorted.map((d) => DAY_SHORT[d]).join(', ');
}

export function getNextAlarmTrigger(alarms: AlarmItem[], now: Date): {
  alarm: AlarmItem;
  triggerDate: Date;
  msRemaining: number;
} | null {
  const enabled = alarms.filter((a) => a.enabled);
  if (enabled.length === 0) return null;

  let best: {alarm: AlarmItem; triggerDate: Date; msRemaining: number} | null = null;

  for (const alarm of enabled) {
    const [hhStr, mmStr] = alarm.time.split(':');
    const hh = Number(hhStr);
    const mm = Number(mmStr);
    if (Number.isNaN(hh) || Number.isNaN(mm)) continue;

    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + dayOffset);
      candidate.setHours(hh, mm, 0, 0);

      if (candidate.getTime() <= now.getTime()) continue;
      if (alarm.days.length > 0 && !alarm.days.includes(candidate.getDay())) continue;

      const msRemaining = candidate.getTime() - now.getTime();
      if (!best || msRemaining < best.msRemaining) {
        best = {alarm, triggerDate: candidate, msRemaining};
      }
      break;
    }
  }

  return best;
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}
