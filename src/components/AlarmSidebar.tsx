import React from 'react';
import {Pencil, Plus, Trash2, Volume2} from 'lucide-react';
import {
  AlarmItem,
  AlarmSettings,
  DifficultyLevel,
  MedicalSpecialty,
  SirenProfile,
} from '../types/alarm';
import {
  DIFFICULTY_LABELS,
  formatScheduleDays,
  SIREN_PROFILES,
  SPECIALTY_LABELS,
} from '../utils/formatters';
import {alarmAudio} from '../utils/alarmAudio';

interface AlarmSidebarProps {
  alarms: AlarmItem[];
  settings: AlarmSettings;
  onAddAlarm: () => void;
  onEditAlarm: (alarm: AlarmItem) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onUpdateSettings: (patch: Partial<AlarmSettings>) => void;
}

export const AlarmSidebar: React.FC<AlarmSidebarProps> = ({
  alarms,
  settings,
  onAddAlarm,
  onEditAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onUpdateSettings,
}) => {
  const handlePreviewSiren = (profile: SirenProfile) => {
    void alarmAudio.unlock().then(() => {
      alarmAudio.previewProfile(profile, settings.maxVolume);
    });
  };

  return (
    <aside className="flex w-full flex-col gap-6 lg:w-[390px] lg:shrink-0">
      {/* Section 1: Shift Alarms */}
      <section className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold tracking-tight text-slate-100">
            Shift Alarms
          </h2>
          <button
            type="button"
            onClick={onAddAlarm}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Alarm
          </button>
        </div>

        {alarms.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 bg-[#07090E] p-6 text-center">
            <p className="text-sm text-slate-400">No shift alarms scheduled.</p>
            <button
              type="button"
              onClick={onAddAlarm}
              className="mt-3 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Schedule your first wake-up alarm
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {alarms.map((alarm) => (
              <div
                key={alarm.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={`font-mono text-2xl font-semibold tabular-nums tracking-tight ${
                        alarm.enabled ? 'text-slate-100' : 'text-slate-500'
                      }`}
                    >
                      {alarm.time}
                    </span>
                    <span className="truncate text-sm font-medium text-slate-300">
                      {alarm.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatScheduleDays(alarm.days)}
                    <span aria-hidden="true"> · </span>
                    {alarm.enabled ? 'Armed' : 'Off'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditAlarm(alarm)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                    aria-label={`Edit ${alarm.label}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(alarm.id)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label={`Delete ${alarm.label}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alarm.enabled}
                    aria-label={`Toggle ${alarm.label}`}
                    onClick={() => {
                      void alarmAudio.unlock();
                      onToggleAlarm(alarm.id);
                    }}
                    className={`relative ml-1 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                      alarm.enabled
                        ? 'border-cyan-400 bg-cyan-500'
                        : 'border-slate-700 bg-slate-800'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition-transform ${
                        alarm.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Acoustic Output & Siren Profile */}
      <section className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-100">
            Acoustic Output
          </h2>
          <button
            type="button"
            onClick={() => handlePreviewSiren(settings.sirenProfile)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-300 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Preview 1.6s
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="siren-select" className="mb-1.5 block text-xs text-slate-400">
              Hospital Siren Waveform
            </label>
            <select
              id="siren-select"
              value={settings.sirenProfile}
              onChange={(e) =>
                onUpdateSettings({sirenProfile: e.target.value as SirenProfile})
              }
              className="w-full rounded-lg border border-slate-700 bg-[#07090E] px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {SIREN_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              {SIREN_PROFILES.find((p) => p.id === settings.sirenProfile)?.description}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="gain-slider" className="text-slate-400">
                Compressor Master Gain
              </label>
              <span className="font-mono font-semibold tabular-nums text-cyan-300">
                {Math.round(settings.maxVolume * 100)}%
              </span>
            </div>
            <input
              id="gain-slider"
              type="range"
              min={35}
              max={100}
              step={5}
              value={Math.round(settings.maxVolume * 100)}
              onChange={(e) =>
                onUpdateSettings({maxVolume: Number(e.target.value) / 100})
              }
              className="h-2 w-full cursor-pointer accent-cyan-400"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs text-slate-400">
              Volume Escalation Ramp
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                {val: 0, label: 'Instant'},
                {val: 10, label: '10s'},
                {val: 20, label: '20s'},
                {val: 30, label: '30s'},
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onUpdateSettings({escalateOverSeconds: opt.val})}
                  className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.escalateOverSeconds === opt.val
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Medical Math Lock Rigor */}
      <section className="rounded-xl border border-slate-800 bg-[#0F141E] p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-tight text-slate-100">
          Medical Math Lock
        </h2>

        <div className="space-y-4">
          <div>
            <span className="mb-1.5 block text-xs text-slate-400">
              Problems Required to Silence Alarm
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {([0, 1, 2, 3] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onUpdateSettings({problemsRequired: count})}
                  className={`min-h-[42px] rounded-lg border font-mono text-xs font-semibold transition-colors whitespace-nowrap ${
                    settings.problemsRequired === count
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {count === 0 ? 'None' : `${count} ${count === 1 ? 'Prob' : 'Probs'}`}
                </button>
              ))}
            </div>
            {settings.problemsRequired === 0 && (
              <p className="mt-1.5 text-xs text-slate-500">
                No math lock active — alarm can be silenced with one tap.
              </p>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-xs text-slate-400">
              Clinical Acuity Tier
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['intern', 'senior', 'fellow'] as DifficultyLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onUpdateSettings({difficulty: lvl})}
                  className={`min-h-[42px] rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    settings.difficulty === lvl
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {DIFFICULTY_LABELS[lvl].split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="specialty-select" className="mb-1.5 block text-xs text-slate-400">
              Problem Domain Focus
            </label>
            <select
              id="specialty-select"
              value={settings.specialty}
              onChange={(e) =>
                onUpdateSettings({specialty: e.target.value as MedicalSpecialty})
              }
              className="w-full rounded-lg border border-slate-700 bg-[#07090E] px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {(Object.keys(SPECIALTY_LABELS) as MedicalSpecialty[]).map((key) => (
                <option key={key} value={key}>
                  {SPECIALTY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <span className="text-xs text-slate-300">
              Show formula hint after 2 failed tries
            </span>
            <input
              type="checkbox"
              checked={settings.allowHintAfterFailures}
              onChange={(e) =>
                onUpdateSettings({allowHintAfterFailures: e.target.checked})
              }
              className="h-4 w-4 accent-cyan-400"
            />
          </label>
        </div>
      </section>
    </aside>
  );
};
