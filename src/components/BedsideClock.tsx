import React from 'react';
import {BellRing, Moon, ShieldCheck, Timer, Volume2, X} from 'lucide-react';
import {AlarmItem, AlarmSettings, ShiftLogEntry} from '../types/alarm';
import {PWAInstallButton} from './PWAInstallButton';
import {
  DIFFICULTY_LABELS,
  formatCountdown,
  formatTimeParts,
  getNextAlarmTrigger,
  SIREN_PROFILES,
  SPECIALTY_LABELS,
} from '../utils/formatters';

interface BedsideClockProps {
  now: Date;
  alarms: AlarmItem[];
  settings: AlarmSettings;
  audioUnlocked: boolean;
  napTargetMs: number | null;
  lastDismissedSummary: {
    entry: ShiftLogEntry;
    lastFormula: string;
  } | null;
  onUnlockAudio: () => void;
  onStartNap: (minutes: number) => void;
  onCancelNap: () => void;
  onTriggerTestAlarm: () => void;
  onToggleNightVision: () => void;
  onDismissSummary: () => void;
}

export const BedsideClock: React.FC<BedsideClockProps> = ({
  now,
  alarms,
  settings,
  audioUnlocked,
  napTargetMs,
  lastDismissedSummary,
  onUnlockAudio,
  onStartNap,
  onCancelNap,
  onTriggerTestAlarm,
  onToggleNightVision,
  onDismissSummary,
}) => {
  const {hours, minutes, seconds, dateLine} = formatTimeParts(now);
  const nextTrigger = getNextAlarmTrigger(alarms, now);
  const napRemainingMs = napTargetMs ? Math.max(0, napTargetMs - now.getTime()) : null;

  const isDim = settings.nightVisionDim;
  const sirenName =
    SIREN_PROFILES.find((s) => s.id === settings.sirenProfile)?.name ?? 'Code Blue Klaxon';

  return (
    <div className="flex flex-col gap-6">
      {/* Main Bedside Timepiece Stage */}
      <div
        className={`relative rounded-xl border p-6 transition-colors sm:p-10 ${
          isDim
            ? 'border-rose-950/70 bg-[#060304]'
            : 'border-slate-800 bg-[#0F141E]'
        }`}
      >
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs font-medium text-slate-400">
            <span>{dateLine}</span>
            <span aria-hidden="true"> · </span>
            <span>{sirenName}</span>
            <span aria-hidden="true"> · </span>
            <span>
              {settings.problemsRequired === 0
                ? 'No math lock'
                : `${settings.problemsRequired} ${
                    settings.problemsRequired === 1 ? 'problem' : 'problems'
                  } to silence`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />

            <button
              type="button"
              onClick={onUnlockAudio}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                audioUnlocked
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              {audioUnlocked ? 'Audio Engine Armed' : 'Arm Audio Engine'}
            </button>

            <button
              type="button"
              onClick={onToggleNightVision}
              aria-pressed={isDim}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isDim
                  ? 'border-rose-500/50 bg-rose-950/40 text-rose-300'
                  : 'border-slate-700 bg-[#07090E] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              {isDim ? 'Night Vision On' : 'Night Vision'}
            </button>
          </div>
        </div>

        {/* Giant Bedside Digital Readout */}
        <div className="my-4 flex flex-col items-center justify-center py-6 text-center sm:py-10">
          <div
            className={`font-mono text-6xl font-bold tracking-tight tabular-nums sm:text-8xl lg:text-[7.5rem] lg:leading-none ${
              isDim ? 'text-rose-500/80' : 'text-slate-50'
            }`}
          >
            <span>{hours}</span>
            <span className={isDim ? 'text-rose-700' : 'text-cyan-400'}>:</span>
            <span>{minutes}</span>
            <span
              className={`ml-2 text-3xl font-medium sm:text-5xl ${
                isDim ? 'text-rose-700/80' : 'text-slate-400'
              }`}
            >
              {seconds}
            </span>
          </div>

          {/* Next Alarm or Active Nap Countdown */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
            {napRemainingMs !== null ? (
              <div className="flex items-center gap-3 text-amber-300">
                <Timer className="h-4 w-4" />
                <span>
                  Call Nap Alarm in{' '}
                  <strong className="font-mono tabular-nums">
                    {formatCountdown(napRemainingMs)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onCancelNap}
                  className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2 py-0.5 text-xs hover:bg-amber-500/15"
                >
                  <X className="h-3 w-3" />
                  Cancel
                </button>
              </div>
            ) : nextTrigger ? (
              <div className={isDim ? 'text-rose-400/80' : 'text-slate-300'}>
                <span>Next alarm: </span>
                <strong className="font-mono tabular-nums text-cyan-300">
                  {nextTrigger.alarm.time}
                </strong>
                <span> ({nextTrigger.alarm.label})</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums text-slate-400">
                  in {formatCountdown(nextTrigger.msRemaining)}
                </span>
              </div>
            ) : (
              <p className="text-slate-500">
                No recurring shift alarms armed. Enable an alarm or start a call nap timer below.
              </p>
            )}
          </div>
        </div>

        {/* Bottom Action Strip: Quick Call-Room Nap Timers + Immediate Fire */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-slate-400">
              Quick Call Nap:
            </span>
            {[15, 25, 45, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  onUnlockAudio();
                  onStartNap(mins);
                }}
                className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3.5 py-1.5 font-mono text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/60 hover:text-cyan-300 whitespace-nowrap shrink-0"
              >
                +{mins} min
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTriggerTestAlarm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
          >
            <BellRing className="h-4 w-4" />
            Trigger Lock Screen Now
          </button>
        </div>
      </div>

      {/* Post-Dismissal Verification Card */}
      {lastDismissedSummary && (
        <div className="rounded-xl border border-emerald-500/30 bg-[#0F141E] p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <h3 className="text-sm font-semibold text-emerald-300">
                  Alarm Silenced — {lastDismissedSummary.entry.alarmLabel}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {lastDismissedSummary.entry.problemsSolved === 0
                    ? 'Silenced directly'
                    : `Solved ${lastDismissedSummary.entry.problemsSolved} problem${
                        lastDismissedSummary.entry.problemsSolved > 1 ? 's' : ''
                      }`}{' '}
                  in{' '}
                  <span className="font-mono tabular-nums text-slate-200">
                    {lastDismissedSummary.entry.secondsToSilence}s
                  </span>
                  <span aria-hidden="true"> · </span>
                  Wrong attempts:{' '}
                  <span className="font-mono tabular-nums text-slate-200">
                    {lastDismissedSummary.entry.wrongAttempts}
                  </span>
                </p>
                <p className="mt-2 font-mono text-xs text-slate-300">
                  {lastDismissedSummary.lastFormula}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissSummary}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              aria-label="Dismiss summary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Active Protocol Summary Strip (Clean 3-column metrics, no nested cards inside cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-4">
          <p className="text-xs text-slate-400">Clinical Acuity</p>
          <p className="mt-1 text-base font-semibold text-slate-100">
            {DIFFICULTY_LABELS[settings.difficulty]}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-4">
          <p className="text-xs text-slate-400">Problem Domain</p>
          <p className="mt-1 truncate text-base font-semibold text-slate-100">
            {SPECIALTY_LABELS[settings.specialty]}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-4">
          <p className="text-xs text-slate-400">Audio Compressor</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-cyan-300">
            {Math.round(settings.maxVolume * 100)}% Gain ·{' '}
            {settings.escalateOverSeconds === 0
              ? 'Instant Max'
              : `${settings.escalateOverSeconds}s Ramp`}
          </p>
        </div>
      </div>
    </div>
  );
};
