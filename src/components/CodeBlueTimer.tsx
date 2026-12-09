import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Syringe,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {alarmAudio} from '../utils/alarmAudio';

type ArrestPathway = 'shockable' | 'non_shockable';

interface CodeEvent {
  id: string;
  elapsedSec: number;
  clockTime: string;
  category: 'cycle' | 'shock' | 'med' | 'airway' | 'status';
  text: string;
}

const CPR_CYCLE_SECONDS = 120; // AHA ACLS 2-minute CPR cycle
const EPI_MIN_SECONDS = 180; // 3-minute minimum interval
const EPI_MAX_SECONDS = 300; // 5-minute maximum interval

const HS_AND_TS = [
  {id: 'hypovolemia', group: 'H', label: 'Hypovolemia', action: 'IV/IO crystalloid bolus'},
  {id: 'hypoxia', group: 'H', label: 'Hypoxia', action: 'Confirm airway, 100% O2, bilateral breath sounds'},
  {id: 'hydrogen', group: 'H', label: 'Hydrogen ion (Acidosis)', action: 'Optimize ventilation; NaHCO3 if severe/toxin'},
  {id: 'kalemia', group: 'H', label: 'Hypo-/Hyperkalemia', action: 'CaCl2 1g + Insulin/D50 + NaHCO3 if hyperK'},
  {id: 'hypothermia', group: 'H', label: 'Hypothermia', action: 'Active core rewarming'},
  {id: 'tension', group: 'T', label: 'Tension Pneumothorax', action: 'Needle decompression / finger thoracostomy'},
  {id: 'tamponade', group: 'T', label: 'Tamponade (Cardiac)', action: 'POCUS + emergent pericardiocentesis'},
  {id: 'toxins', group: 'T', label: 'Toxins', action: 'Targeted antidote (naloxone, lipid emulsion, glucagon)'},
  {id: 'thrombosis_pe', group: 'T', label: 'Thrombosis (Pulmonary)', action: 'Systemic thrombolysis / thrombectomy'},
  {id: 'thrombosis_mi', group: 'T', label: 'Thrombosis (Coronary)', action: 'Emergent cath lab / PCI post-ROSC'},
];

const formatMMSS = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const nowHHMMSS = (): string =>
  new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

export const CodeBlueTimer: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'rosc'>('idle');
  const [pathway, setPathway] = useState<ArrestPathway>('shockable');
  const [totalElapsedSec, setTotalElapsedSec] = useState(0);
  const [cycleRemainingSec, setCycleRemainingSec] = useState(CPR_CYCLE_SECONDS);
  const [epiElapsedSec, setEpiElapsedSec] = useState<number | null>(null);

  const [cycleCount, setCycleCount] = useState(1);
  const [shockCount, setShockCount] = useState(0);
  const [epiCount, setEpiCount] = useState(0);
  const [amioCount, setAmioCount] = useState(0);
  const [shockEnergyJ, setShockEnergyJ] = useState(200);
  const [airwaySecured, setAirwaySecured] = useState(false);

  const [metronomeOn, setMetronomeOn] = useState(false);
  const [soundAlertsOn, setSoundAlertsOn] = useState(true);
  const [events, setEvents] = useState<CodeEvent[]>([]);
  const [checkedCauses, setCheckedCauses] = useState<string[]>([]);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const cycleAlertFiredRef = useRef(false);
  const epiAlertFiredRef = useRef(false);
  const beatCountRef = useRef(0);

  const appendEvent = useCallback(
    (category: CodeEvent['category'], text: string, overrideElapsed?: number) => {
      setEvents((prev) => [
        {
          id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          elapsedSec: overrideElapsed ?? totalElapsedSec,
          clockTime: nowHHMMSS(),
          category,
          text,
        },
        ...prev,
      ]);
    },
    [totalElapsedSec],
  );

  // Main 1-second resuscitation clock
  useEffect(() => {
    if (status !== 'running') return;

    const timer = window.setInterval(() => {
      setTotalElapsedSec((prev) => prev + 1);

      setCycleRemainingSec((prev) => {
        if (prev <= 1) {
          if (soundAlertsOn && !cycleAlertFiredRef.current) {
            cycleAlertFiredRef.current = true;
            alarmAudio.playCycleCheckAlert();
          }
          return 0;
        }
        return prev - 1;
      });

      setEpiElapsedSec((prev) => {
        if (prev === null) return null;
        const next = prev + 1;
        if (soundAlertsOn && next >= EPI_MIN_SECONDS && !epiAlertFiredRef.current) {
          epiAlertFiredRef.current = true;
          alarmAudio.playEpiReminderChime();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [soundAlertsOn, status]);

  // 110 BPM ACLS CPR Compression Metronome (AHA target: 100-120/min)
  useEffect(() => {
    if (status !== 'running' || !metronomeOn) return;
    beatCountRef.current = 0;
    const intervalMs = Math.round(60000 / 110); // ~545ms for 110 compressions/min
    const metronomeTimer = window.setInterval(() => {
      beatCountRef.current += 1;
      alarmAudio.playMetronomeTick(beatCountRef.current % 4 === 1);
    }, intervalMs);

    return () => window.clearInterval(metronomeTimer);
  }, [metronomeOn, status]);

  const handleStartCode = () => {
    void alarmAudio.unlock();
    if (status === 'idle') {
      setTotalElapsedSec(0);
      setCycleRemainingSec(CPR_CYCLE_SECONDS);
      setEpiElapsedSec(0);
      setCycleCount(1);
      setShockCount(0);
      setEpiCount(0);
      setAmioCount(0);
      setAirwaySecured(false);
      cycleAlertFiredRef.current = false;
      epiAlertFiredRef.current = false;
      setEvents([
        {
          id: `evt_start_${Date.now()}`,
          elapsedSec: 0,
          clockTime: nowHHMMSS(),
          category: 'status',
          text: `Code Blue initiated (${
            pathway === 'shockable' ? 'VF / pVT Pathway' : 'PEA / Asystole Pathway'
          }) — High-quality CPR started`,
        },
      ]);
      setStatus('running');
    } else if (status === 'paused') {
      appendEvent('status', 'Resuscitation timer resumed');
      setStatus('running');
    }
  };

  const handlePauseCode = () => {
    if (status === 'running') {
      setStatus('paused');
      appendEvent('status', 'Resuscitation timer paused');
    }
  };

  const handleResetCode = () => {
    setStatus('idle');
    setTotalElapsedSec(0);
    setCycleRemainingSec(CPR_CYCLE_SECONDS);
    setEpiElapsedSec(null);
    setCycleCount(1);
    setShockCount(0);
    setEpiCount(0);
    setAmioCount(0);
    setAirwaySecured(false);
    setMetronomeOn(false);
    setEvents([]);
    setCheckedCauses([]);
    cycleAlertFiredRef.current = false;
    epiAlertFiredRef.current = false;
  };

  const handleRhythmCheck = (newPathway?: ArrestPathway) => {
    void alarmAudio.unlock();
    if (status === 'idle') {
      handleStartCode();
      return;
    }
    if (newPathway && newPathway !== pathway) {
      setPathway(newPathway);
    }
    const activePath = newPathway ?? pathway;
    setCycleRemainingSec(CPR_CYCLE_SECONDS);
    setCycleCount((c) => c + 1);
    cycleAlertFiredRef.current = false;
    appendEvent(
      'cycle',
      `2-min Rhythm & Pulse Check — ${
        activePath === 'shockable' ? 'VF / pVT (Shockable)' : 'PEA / Asystole (Non-Shockable)'
      }; compressor switched`,
    );
  };

  const handleShock = () => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    const nextShock = shockCount + 1;
    setShockCount(nextShock);
    setPathway('shockable');
    setCycleRemainingSec(CPR_CYCLE_SECONDS);
    cycleAlertFiredRef.current = false;
    appendEvent('shock', `Shock #${nextShock} delivered (${shockEnergyJ} J biphasic) — Resume CPR immediately`);
  };

  const handleEpinephrine = () => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    const nextEpi = epiCount + 1;
    setEpiCount(nextEpi);
    setEpiElapsedSec(0);
    epiAlertFiredRef.current = false;
    appendEvent('med', `Epinephrine 1 mg IV/IO administered (Dose #${nextEpi})`);
  };

  const handleAmiodarone = () => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    const doseMg = amioCount === 0 ? 300 : 150;
    const nextAmio = amioCount + 1;
    setAmioCount(nextAmio);
    appendEvent('med', `Amiodarone ${doseMg} mg IV/IO bolus administered (Dose #${nextAmio})`);
  };

  const handleLidocaine = () => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    appendEvent('med', 'Lidocaine 1–1.5 mg/kg IV/IO administered (alternative antiarrhythmic)');
  };

  const handleQuickMed = (label: string) => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    appendEvent('med', label);
  };

  const handleAirway = () => {
    void alarmAudio.unlock();
    if (status === 'idle') handleStartCode();
    setAirwaySecured(true);
    appendEvent(
      'airway',
      'Advanced airway placed (ETT/supraglottic) + waveform capnography — Continuous compressions, 10 breaths/min',
    );
  };

  const handleRosc = () => {
    setStatus('rosc');
    setMetronomeOn(false);
    appendEvent('status', 'ROSC ACHIEVED — Transition to Post-Cardiac Arrest Care');
  };

  const handleUndoLast = () => {
    setEvents((prev) => prev.slice(1));
  };

  const handleCopySummary = async () => {
    const lines = [
      `CODE BLUE ACLS SUMMARY`,
      `Outcome: ${status === 'rosc' ? 'ROSC Achieved' : status.toUpperCase()}`,
      `Total Duration: ${formatMMSS(totalElapsedSec)} | CPR Cycles: ${cycleCount} | Shocks: ${shockCount} | Epi 1mg: ${epiCount} | Amio doses: ${amioCount}`,
      ``,
      `CHRONOLOGICAL LOG (Newest First):`,
      ...events.map((e) => `[${e.clockTime} | T+${formatMMSS(e.elapsedSec)}] ${e.text}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleCause = (id: string) => {
    setCheckedCauses((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  // Dynamic AHA ACLS Next-Step Prompt
  const nextStepGuidance = useMemo(() => {
    if (status === 'rosc') {
      return {
        tone: 'emerald',
        title: 'ROSC Achieved — Immediate Post-Cardiac Arrest Care',
        detail:
          'Target SpO2 92–98%, ETCO2 35–45 mmHg (10 breaths/min), SBP >= 90 mmHg / MAP >= 65 mmHg, obtain 12-lead ECG, evaluate for emergent PCI & Targeted Temperature Management (32–37.5°C).',
      };
    }

    if (cycleRemainingSec === 0 && status === 'running') {
      return {
        tone: 'rose',
        title: '2-Minute Cycle Complete — Check Rhythm & Switch Compressor',
        detail:
          'Minimize pause < 10 seconds. Check carotid/femoral pulse only if organized rhythm is present.',
      };
    }

    if (epiElapsedSec !== null && epiElapsedSec >= EPI_MIN_SECONDS) {
      return {
        tone: 'amber',
        title:
          epiElapsedSec >= EPI_MAX_SECONDS
            ? 'Epinephrine 1 mg Overdue (>= 5 min)'
            : 'Epinephrine 1 mg IV/IO Due (3–5 min window)',
        detail: 'Administer Epinephrine 1 mg IV/IO followed by 20 mL saline flush and elevate extremity.',
      };
    }

    if (pathway === 'shockable') {
      if (shockCount === 0) {
        return {
          tone: 'cyan',
          title: 'VF / pVT Pathway — Deliver Shock #1 ASAP',
          detail: `Defibrillate at ${shockEnergyJ} J biphasic, then resume chest compressions immediately for 2 minutes.`,
        };
      }
      if (shockCount === 1 && epiCount === 0) {
        return {
          tone: 'cyan',
          title: 'Post-Shock #1: Establish IV/IO Access & Prepare Epinephrine 1 mg',
          detail: 'Continue uninterrupted CPR (100–120/min). Give Epinephrine 1 mg after Shock #2.',
        };
      }
      if (shockCount >= 2 && epiCount === 0) {
        return {
          tone: 'amber',
          title: 'Give Epinephrine 1 mg IV/IO Now (Post-Shock #2)',
          detail: 'Repeat Epinephrine 1 mg every 3–5 minutes; prepare Amiodarone 300 mg if VF/pVT persists at Shock #3.',
        };
      }
      if (shockCount >= 3 && amioCount === 0) {
        return {
          tone: 'amber',
          title: 'Refractory VF/pVT — Give Amiodarone 300 mg IV/IO',
          detail: 'Alternative: Lidocaine 1–1.5 mg/kg IV/IO. Continue 2-minute CPR cycles and treat Hs & Ts.',
        };
      }
      if (shockCount >= 5 && amioCount === 1) {
        return {
          tone: 'amber',
          title: 'Consider Second Dose Amiodarone 150 mg IV/IO',
          detail: 'Max 2 bolus doses of Amiodarone (300 mg then 150 mg). Evaluate reversible Hs & Ts.',
        };
      }
      return {
        tone: 'cyan',
        title: 'Continue High-Quality CPR (100–120/min, Depth >= 2 in)',
        detail: 'Minimize interruptions, full chest recoil, avoid hyperventilation; check rhythm at 2:00 mark.',
      };
    }

    // Non-shockable (PEA / Asystole)
    if (epiCount === 0) {
      return {
        tone: 'amber',
        title: 'PEA / Asystole — Give Epinephrine 1 mg IV/IO ASAP',
        detail:
          'Non-shockable arrests receive Epinephrine 1 mg as soon as IV/IO access is established, then every 3–5 min.',
      };
    }

    return {
      tone: 'cyan',
      title: 'Continue CPR & Actively Search Reversible Causes (Hs & Ts)',
      detail: 'Repeat rhythm check every 2 minutes; if rhythm converts to VF/pVT, switch to Shockable pathway.',
    };
  }, [amioCount, cycleRemainingSec, epiCount, epiElapsedSec, pathway, shockCount, shockEnergyJ, status]);

  const epiStatusText =
    epiElapsedSec === null
      ? 'Not started'
      : epiElapsedSec >= EPI_MAX_SECONDS
        ? 'OVERDUE (>= 5m)'
        : epiElapsedSec >= EPI_MIN_SECONDS
          ? 'DUE NOW (3–5m)'
          : 'Within window';

  return (
    <div className="flex flex-col gap-6">
      {/* Top Code Control & Pathway Ribbon */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-50">
              Code Blue ACLS Timer
            </h2>
            <div className="flex items-center gap-1 rounded-lg bg-[#07090E] p-1">
              <button
                type="button"
                onClick={() => setPathway('shockable')}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  pathway === 'shockable'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                VF / pVT (Shockable)
              </button>
              <button
                type="button"
                onClick={() => setPathway('non_shockable')}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  pathway === 'non_shockable'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                PEA / Asystole
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void alarmAudio.unlock();
                setMetronomeOn((v) => !v);
              }}
              aria-pressed={metronomeOn}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                metronomeOn
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-[#07090E] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {metronomeOn ? '110 BPM Metronome On' : '110 BPM Metronome'}
            </button>

            <button
              type="button"
              onClick={() => setSoundAlertsOn((v) => !v)}
              aria-pressed={soundAlertsOn}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 whitespace-nowrap shrink-0"
            >
              {soundAlertsOn ? (
                <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-500" />
              )}
              {soundAlertsOn ? 'Cycle Alerts On' : 'Alerts Muted'}
            </button>

            {status === 'idle' || status === 'paused' ? (
              <button
                type="button"
                onClick={handleStartCode}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                {status === 'paused' ? 'Resume Code' : 'Start Code Blue'}
              </button>
            ) : status === 'running' ? (
              <button
                type="button"
                onClick={handlePauseCode}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleResetCode}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Dynamic AHA ACLS Guidance Banner */}
        <div
          className={`mt-4 rounded-lg border p-4 ${
            nextStepGuidance.tone === 'rose'
              ? 'border-rose-500/60 bg-rose-950/35 text-rose-100'
              : nextStepGuidance.tone === 'amber'
                ? 'border-amber-500/60 bg-amber-950/30 text-amber-100'
                : nextStepGuidance.tone === 'emerald'
                  ? 'border-emerald-500/50 bg-emerald-950/25 text-emerald-100'
                  : 'border-cyan-500/40 bg-cyan-950/20 text-cyan-100'
          }`}
        >
          <p className="text-sm font-semibold">{nextStepGuidance.title}</p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{nextStepGuidance.detail}</p>
        </div>
      </div>

      {/* Three Precision Resuscitation Timers */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. Total Code Elapsed */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Code Elapsed</span>
            <span className="font-mono font-semibold text-slate-300">
              {status === 'rosc' ? 'ROSC' : status.toUpperCase()}
            </span>
          </div>
          <p className="mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums text-slate-50">
            {formatMMSS(totalElapsedSec)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Cycle #{cycleCount}
            <span aria-hidden="true"> · </span>
            Shocks: <span className="font-mono text-slate-200">{shockCount}</span>
            <span aria-hidden="true"> · </span>
            Epi: <span className="font-mono text-slate-200">{epiCount}</span>
          </p>
        </div>

        {/* 2. 2-Minute CPR Cycle Countdown */}
        <div
          className={`rounded-xl border p-5 ${
            cycleRemainingSec === 0 && status === 'running'
              ? 'border-rose-500 bg-rose-950/30'
              : 'border-slate-800 bg-[#0F141E]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>2-Min CPR Cycle / Rhythm Check</span>
            <span
              className={`font-mono font-semibold ${
                cycleRemainingSec === 0 ? 'text-rose-400' : 'text-cyan-400'
              }`}
            >
              {cycleRemainingSec === 0 ? 'CHECK RHYTHM' : 'CPR ACTIVE'}
            </span>
          </div>
          <p
            className={`mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums ${
              cycleRemainingSec <= 15 && status === 'running'
                ? 'text-rose-400'
                : 'text-cyan-300'
            }`}
          >
            {formatMMSS(cycleRemainingSec)}
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                cycleRemainingSec <= 15 ? 'bg-rose-500' : 'bg-cyan-400'
              }`}
              style={{width: `${Math.round((cycleRemainingSec / CPR_CYCLE_SECONDS) * 100)}%`}}
            />
          </div>
        </div>

        {/* 3. Epinephrine q3-5 min Interval */}
        <div
          className={`rounded-xl border p-5 ${
            epiElapsedSec !== null && epiElapsedSec >= EPI_MIN_SECONDS
              ? 'border-amber-500/70 bg-amber-950/20'
              : 'border-slate-800 bg-[#0F141E]'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Since Last Epinephrine (q3–5m)</span>
            <span
              className={`font-mono font-semibold ${
                epiElapsedSec !== null && epiElapsedSec >= EPI_MAX_SECONDS
                  ? 'text-rose-400'
                  : epiElapsedSec !== null && epiElapsedSec >= EPI_MIN_SECONDS
                    ? 'text-amber-300'
                    : 'text-slate-300'
              }`}
            >
              {epiStatusText}
            </span>
          </div>
          <p
            className={`mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums ${
              epiElapsedSec !== null && epiElapsedSec >= EPI_MIN_SECONDS
                ? 'text-amber-300'
                : 'text-slate-100'
            }`}
          >
            {epiElapsedSec === null ? '00:00' : formatMMSS(epiElapsedSec)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Doses given: <span className="font-mono text-slate-200">{epiCount} mg</span>
            <span aria-hidden="true"> · </span>
            Amio: <span className="font-mono text-slate-200">{amioCount}</span>
          </p>
        </div>
      </div>

      {/* One-Tap ACLS Intervention Pad */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-100">
            One-Tap Bedside Interventions
          </h3>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Biphasic Energy:</span>
            {[120, 150, 200, 360].map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setShockEnergyJ(j)}
                className={`min-h-[34px] rounded border px-2.5 font-mono text-xs transition-colors ${
                  shockEnergyJ === j
                    ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                    : 'border-slate-800 bg-[#07090E] text-slate-400 hover:text-slate-200'
                }`}
              >
                {j}J
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={handleShock}
            className="flex min-h-[54px] flex-col items-start justify-center rounded-lg border border-rose-500/50 bg-rose-950/30 px-4 py-2.5 text-left transition-colors hover:bg-rose-900/40"
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-200">
              <Zap className="h-4 w-4 text-rose-400" />
              Shock ({shockEnergyJ}J)
            </span>
            <span className="mt-0.5 font-mono text-[11px] text-rose-300/80">
              Count: {shockCount} · Resets 2m CPR
            </span>
          </button>

          <button
            type="button"
            onClick={handleEpinephrine}
            className="flex min-h-[54px] flex-col items-start justify-center rounded-lg border border-amber-500/50 bg-amber-950/25 px-4 py-2.5 text-left transition-colors hover:bg-amber-900/35"
          >
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200">
              <Syringe className="h-4 w-4 text-amber-400" />
              Epinephrine 1 mg
            </span>
            <span className="mt-0.5 font-mono text-[11px] text-amber-300/80">
              IV/IO · Resets q3–5m timer
            </span>
          </button>

          <button
            type="button"
            onClick={handleAmiodarone}
            className="flex min-h-[54px] flex-col items-start justify-center rounded-lg border border-cyan-500/40 bg-cyan-950/20 px-4 py-2.5 text-left transition-colors hover:bg-cyan-900/30"
          >
            <span className="text-sm font-semibold text-cyan-200">
              Amiodarone {amioCount === 0 ? '300 mg' : '150 mg'}
            </span>
            <span className="mt-0.5 font-mono text-[11px] text-cyan-300/80">
              {amioCount === 0 ? '1st bolus dose' : amioCount === 1 ? '2nd bolus dose' : `Given ${amioCount}×`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRhythmCheck()}
            className="flex min-h-[54px] flex-col items-start justify-center rounded-lg border border-slate-700 bg-[#07090E] px-4 py-2.5 text-left transition-colors hover:border-cyan-500/50 hover:bg-slate-800/70"
          >
            <span className="text-sm font-semibold text-slate-100">Rhythm Check</span>
            <span className="mt-0.5 font-mono text-[11px] text-slate-400">
              Reset 2:00 & switch CPR
            </span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={handleLidocaine}
            className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            Lidocaine 1–1.5 mg/kg
          </button>
          <button
            type="button"
            onClick={handleAirway}
            className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-medium ${
              airwaySecured
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-[#07090E] text-slate-200 hover:border-slate-500'
            }`}
          >
            {airwaySecured ? 'Advanced Airway Secured' : 'Secure Airway + ETCO2'}
          </button>
          <button
            type="button"
            onClick={() => handleQuickMed('Magnesium Sulfate 2 g IV (Torsades)')}
            className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            MgSO4 2 g (Torsades)
          </button>
          <button
            type="button"
            onClick={() => handleQuickMed('Calcium Chloride 1 g IV + Insulin/D50 (HyperK)')}
            className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            CaCl2 1 g (HyperK)
          </button>
          <button
            type="button"
            onClick={() => handleQuickMed('Sodium Bicarbonate 50 mEq IV push')}
            className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            NaHCO3 50 mEq
          </button>

          <button
            type="button"
            onClick={handleRosc}
            disabled={status === 'idle'}
            className="ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            ROSC Achieved
          </button>
        </div>
      </div>

      {/* Bottom Split: Reversible Causes (Hs & Ts) + Live Code Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Hs & Ts Interactive Checklist */}
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Reversible Causes (Hs & Ts)
            </h3>
            <span className="font-mono text-xs text-slate-400">
              {checkedCauses.length} / {HS_AND_TS.length} evaluated
            </span>
          </div>

          <div className="divide-y divide-slate-800/70">
            {HS_AND_TS.map((item) => {
              const checked = checkedCauses.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCause(item.id)}
                  className="flex w-full items-start justify-between gap-3 py-2.5 text-left transition-colors hover:bg-slate-800/30"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold ${
                        checked ? 'text-emerald-300 line-through' : 'text-slate-200'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-cyan-400">[{item.group}]</span>
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.action}</p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                        : 'border-slate-700 bg-[#07090E]'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chronological Event Log */}
        <div className="flex flex-col rounded-xl border border-slate-800 bg-[#0F141E] p-5 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              Code Blue Timestamped Log
            </h3>
            <div className="flex items-center gap-2">
              {events.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleUndoLast}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded border border-slate-700 px-2.5 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedSummary ? 'Copied for EMR' : 'Copy Code Note'}
                  </button>
                </>
              )}
            </div>
          </div>

          {events.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#07090E] p-8 text-center">
              <p className="text-xs text-slate-400">
                Press <strong>Start Code Blue</strong> or tap any intervention button to begin logging timestamps for your code note.
              </p>
            </div>
          ) : (
            <div className="max-h-[420px] divide-y divide-slate-800/80 overflow-y-auto pr-1">
              {events.map((evt) => (
                <div key={evt.id} className="py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
                    <span>{evt.clockTime}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-cyan-400">T+{formatMMSS(evt.elapsedSec)}</span>
                  </div>
                  <p
                    className={`mt-0.5 leading-relaxed ${
                      evt.category === 'shock'
                        ? 'font-medium text-rose-300'
                        : evt.category === 'med'
                          ? 'font-medium text-amber-200'
                          : 'text-slate-200'
                    }`}
                  >
                    {evt.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
