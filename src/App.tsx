import {useCallback, useEffect, useState} from 'react';
import {AclsGuidelines} from './components/AclsGuidelines';
import {AlarmLockScreen} from './components/AlarmLockScreen';
import {AlarmModal} from './components/AlarmModal';
import {AlarmSidebar} from './components/AlarmSidebar';
import {BedsideClock} from './components/BedsideClock';
import {CodeBlueTimer} from './components/CodeBlueTimer';
import {FormulaReference} from './components/FormulaReference';
import {PalsGuidelines} from './components/PalsGuidelines';
import {PracticeDrill} from './components/PracticeDrill';
import {ShiftLog} from './components/ShiftLog';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {AlarmItem, AlarmSettings, ShiftLogEntry} from './types/alarm';
import {alarmAudio} from './utils/alarmAudio';

type NavTab = 'clock' | 'code_blue' | 'acls' | 'math' | 'log';

const STORAGE_KEYS = {
  alarms: 'nightfloat_alarms_v1',
  settings: 'nightfloat_settings_v1',
  logs: 'nightfloat_logs_v1',
};

const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'alarm_prerounds',
    time: '05:15',
    label: 'MICU Pre-Rounds',
    enabled: true,
    days: [1, 2, 3, 4, 5],
  },
  {
    id: 'alarm_crosscover',
    time: '02:30',
    label: 'Cross-Cover Nap',
    enabled: false,
    days: [],
  },
  {
    id: 'alarm_signout',
    time: '06:15',
    label: 'Morning Sign-Out',
    enabled: false,
    days: [0, 6],
  },
];

const DEFAULT_SETTINGS: AlarmSettings = {
  sirenProfile: 'code_blue',
  maxVolume: 0.95,
  escalateOverSeconds: 10,
  problemsRequired: 2,
  difficulty: 'senior',
  specialty: 'all',
  nightVisionDim: false,
  allowHintAfterFailures: true,
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<NavTab>('clock');
  const [guideSubTab, setGuideSubTab] = useState<'acls' | 'pals'>('acls');
  const [mathSubTab, setMathSubTab] = useState<'drill' | 'formulas'>('drill');
  const [now, setNow] = useState<Date>(() => new Date());

  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.alarms, DEFAULT_ALARMS),
  );
  const [settings, setSettings] = useState<AlarmSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<AlarmSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [logs, setLogs] = useState<ShiftLogEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.logs, []),
  );

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [napTargetMs, setNapTargetMs] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<AlarmItem | null>(null);

  const [ringingState, setRingingState] = useState<{
    alarmLabel: string;
    triggeredAtMs: number;
  } | null>(null);

  const [lastDismissedSummary, setLastDismissedSummary] = useState<{
    entry: ShiftLogEntry;
    lastFormula: string;
  } | null>(null);

  // Persist alarms, settings, and shift logs
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
    } catch {
      // ignore storage quota errors
    }
  }, [alarms]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
    } catch {
      // ignore
    }
  }, [logs]);

  // Unlock Web Audio on any early user gesture so scheduled alarms fire reliably
  const handleUnlockAudio = useCallback(async () => {
    const unlocked = await alarmAudio.unlock();
    if (unlocked || alarmAudio.getState() === 'running') {
      setAudioUnlocked(true);
    }
  }, []);

  useEffect(() => {
    const onFirstGesture = () => {
      void handleUnlockAudio();
    };
    window.addEventListener('pointerdown', onFirstGesture, {once: true});
    window.addEventListener('keydown', onFirstGesture, {once: true});
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, [handleUnlockAudio]);

  // Trigger alarm helper
  const fireAlarm = useCallback(
    (label: string) => {
      if (ringingState) return;
      void alarmAudio.unlock().then(() => {
        alarmAudio.startAlarm(
          settings.sirenProfile,
          settings.maxVolume,
          settings.escalateOverSeconds,
        );
      });
      setRingingState({
        alarmLabel: label,
        triggeredAtMs: Date.now(),
      });
    },
    [
      ringingState,
      settings.escalateOverSeconds,
      settings.maxVolume,
      settings.sirenProfile,
    ],
  );

  // Guard against accidental tab close while alarm is ringing
  useEffect(() => {
    if (!ringingState) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [ringingState]);

  // Main clock + alarm scheduler loop
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = new Date();
      setNow(current);

      if (ringingState) return;

      // Check quick call nap timer
      if (napTargetMs !== null && current.getTime() >= napTargetMs) {
        setNapTargetMs(null);
        fireAlarm('Call Room Nap Timer');
        return;
      }

      // Check scheduled alarms at HH:mm
      const hh = String(current.getHours()).padStart(2, '0');
      const mm = String(current.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;
      const minuteStamp = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()} ${hhmm}`;
      const dayOfWeek = current.getDay();

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        if (alarm.time !== hhmm) continue;
        if (alarm.lastTriggeredDate === minuteStamp) continue;
        if (alarm.days.length > 0 && !alarm.days.includes(dayOfWeek)) continue;

        setAlarms((prev) =>
          prev.map((a) =>
            a.id === alarm.id
              ? {
                  ...a,
                  lastTriggeredDate: minuteStamp,
                  enabled: a.days.length === 0 ? false : a.enabled,
                }
              : a,
          ),
        );
        fireAlarm(alarm.label);
        break;
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [alarms, fireAlarm, napTargetMs, ringingState]);

  const handleSaveAlarm = (data: {
    id?: string;
    time: string;
    label: string;
    days: number[];
  }) => {
    void handleUnlockAudio();
    if (data.id) {
      setAlarms((prev) =>
        prev.map((a) =>
          a.id === data.id
            ? {
                ...a,
                time: data.time,
                label: data.label,
                days: data.days,
                enabled: true,
                lastTriggeredDate: undefined,
              }
            : a,
        ),
      );
    } else {
      const newAlarm: AlarmItem = {
        id: `alarm_${Date.now()}`,
        time: data.time,
        label: data.label,
        enabled: true,
        days: data.days,
      };
      setAlarms((prev) => [...prev, newAlarm]);
    }
  };

  const handleToggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) =>
        a.id === id
          ? {...a, enabled: !a.enabled, lastTriggeredDate: undefined}
          : a,
      ),
    );
  };

  const handleDeleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const handleUpdateSettings = (patch: Partial<AlarmSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  };

  const handleLockComplete = (stats: {
    problemsSolved: number;
    wrongAttempts: number;
    secondsToSilence: number;
    lastFormula: string;
  }) => {
    if (!ringingState) return;
    const entry: ShiftLogEntry = {
      id: `log_${Date.now()}`,
      alarmLabel: ringingState.alarmLabel,
      triggeredAt: new Date(ringingState.triggeredAtMs).toISOString(),
      silencedAt: new Date().toISOString(),
      secondsToSilence: stats.secondsToSilence,
      problemsSolved: stats.problemsSolved,
      wrongAttempts: stats.wrongAttempts,
      difficulty: settings.difficulty,
      sirenProfile: settings.sirenProfile,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 50));
    setLastDismissedSummary({entry, lastFormula: stats.lastFormula});
    setRingingState(null);
  };

  const navItems: Array<{id: NavTab; label: string}> = [
    {id: 'clock', label: 'Clock & Alarms'},
    {id: 'code_blue', label: 'Code Blue'},
    {id: 'acls', label: 'ACLS & PALS'},
    {id: 'math', label: 'Math & Formulas'},
    {id: 'log', label: 'Shift Log'},
  ];

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="border-b border-slate-800/90 bg-[#07090E]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-4 py-3.5 sm:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('clock')}
            className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            Physician Alarm Clock
          </button>

          {/* Zone 2: Single-line Text Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-cyan-400 text-slate-50'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fireAlarm('Test Alarm Lockout')}
              className="min-h-[40px] rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
            >
              Test Alarm
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip (Only shown below md) */}
        <nav
          aria-label="Mobile sections"
          className="flex items-center gap-4 overflow-x-auto border-t border-slate-800/80 px-4 py-2 md:hidden"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[36px] border-b-2 px-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'border-cyan-400 text-slate-50'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">
        {activeTab === 'clock' ? (
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <AlarmSidebar
              alarms={alarms}
              settings={settings}
              onAddAlarm={() => {
                setEditingAlarm(null);
                setModalOpen(true);
              }}
              onEditAlarm={(alarm) => {
                setEditingAlarm(alarm);
                setModalOpen(true);
              }}
              onToggleAlarm={handleToggleAlarm}
              onDeleteAlarm={handleDeleteAlarm}
              onUpdateSettings={handleUpdateSettings}
            />

            <div className="min-w-0 flex-1">
              <BedsideClock
                now={now}
                alarms={alarms}
                settings={settings}
                audioUnlocked={audioUnlocked}
                napTargetMs={napTargetMs}
                lastDismissedSummary={lastDismissedSummary}
                onUnlockAudio={() => void handleUnlockAudio()}
                onStartNap={(mins) => setNapTargetMs(Date.now() + mins * 60 * 1000)}
                onCancelNap={() => setNapTargetMs(null)}
                onTriggerTestAlarm={() => fireAlarm('Manual Lockout Drill')}
                onToggleNightVision={() =>
                  handleUpdateSettings({nightVisionDim: !settings.nightVisionDim})
                }
                onDismissSummary={() => setLastDismissedSummary(null)}
              />
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            {activeTab === 'code_blue' && <CodeBlueTimer />}

            {activeTab === 'acls' && (
              <div className="flex flex-col gap-6">
                <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-800 bg-[#0F141E] p-1">
                  <button
                    type="button"
                    onClick={() => setGuideSubTab('acls')}
                    className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      guideSubTab === 'acls'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Adult ACLS
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuideSubTab('pals')}
                    className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      guideSubTab === 'pals'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Pediatric PALS
                  </button>
                </div>

                {guideSubTab === 'acls' ? <AclsGuidelines /> : <PalsGuidelines />}
              </div>
            )}

            {activeTab === 'math' && (
              <div className="flex flex-col gap-6">
                <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-800 bg-[#0F141E] p-1">
                  <button
                    type="button"
                    onClick={() => setMathSubTab('drill')}
                    className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mathSubTab === 'drill'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Practice Drill
                  </button>
                  <button
                    type="button"
                    onClick={() => setMathSubTab('formulas')}
                    className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      mathSubTab === 'formulas'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Formula Reference
                  </button>
                </div>

                {mathSubTab === 'drill' ? (
                  <PracticeDrill
                    defaultDifficulty={settings.difficulty}
                    defaultSpecialty={settings.specialty}
                  />
                ) : (
                  <FormulaReference />
                )}
              </div>
            )}

            {activeTab === 'log' && (
              <ShiftLog logs={logs} onClearLogs={() => setLogs([])} />
            )}
          </div>
        )}
      </main>

      <AlarmModal
        isOpen={modalOpen}
        editingAlarm={editingAlarm}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveAlarm}
      />

      {ringingState && (
        <AlarmLockScreen
          alarmLabel={ringingState.alarmLabel}
          triggeredAtMs={ringingState.triggeredAtMs}
          settings={settings}
          onComplete={handleLockComplete}
        />
      )}

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-40 rounded-lg border border-amber-500/50 bg-[#0F141E] px-3.5 py-2 text-xs font-medium text-amber-200">
          Offline Mode — Alarms, ACLS/PALS guides, and medical math work offline.
        </div>
      )}
    </div>
  );
}
