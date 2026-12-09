import React from 'react';
import {Trash2} from 'lucide-react';
import {ShiftLogEntry} from '../types/alarm';
import {DIFFICULTY_LABELS, SIREN_PROFILES} from '../utils/formatters';

interface ShiftLogProps {
  logs: ShiftLogEntry[];
  onClearLogs: () => void;
}

export const ShiftLog: React.FC<ShiftLogProps> = ({logs, onClearLogs}) => {
  const totalSessions = logs.length;
  const avgSeconds =
    totalSessions > 0
      ? Math.round(logs.reduce((sum, l) => sum + l.secondsToSilence, 0) / totalSessions)
      : 0;
  const totalSolved = logs.reduce((sum, l) => sum + l.problemsSolved, 0);
  const totalWrong = logs.reduce((sum, l) => sum + l.wrongAttempts, 0);
  const firstTryAccuracy =
    totalSolved + totalWrong > 0
      ? Math.round((totalSolved / (totalSolved + totalWrong)) * 100)
      : 100;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-50">
              Wake-Up Shift Log
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Recorded alarm lockouts, time to silence, and calculation accuracy on call.
            </p>
          </div>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-300 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Log
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Alarms Silenced</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-100">
              {totalSessions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Mean Time to Silence</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-300">
              {avgSeconds}s
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Calculation Accuracy</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
              {totalSolved + totalWrong > 0 ? `${firstTryAccuracy}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0F141E] p-10 text-center">
          <p className="text-sm text-slate-400">
            No wake-up dismissals logged yet. Trigger a test alarm or let a scheduled alarm fire to record your wake-up latency.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F141E]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="px-5 py-3.5 font-medium">Alarm</th>
                <th className="px-5 py-3.5 font-medium">Silenced At</th>
                <th className="px-5 py-3.5 font-medium">Acuity</th>
                <th className="px-5 py-3.5 font-medium">Siren</th>
                <th className="px-5 py-3.5 text-right font-medium">Solved</th>
                <th className="px-5 py-3.5 text-right font-medium">Wrong</th>
                <th className="px-5 py-3.5 text-right font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {logs.map((entry) => {
                const sirenLabel =
                  SIREN_PROFILES.find((s) => s.id === entry.sirenProfile)?.name ??
                  entry.sirenProfile;
                const d = new Date(entry.silencedAt);
                return (
                  <tr key={entry.id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-medium text-slate-100">
                      {entry.alarmLabel}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-400">
                      {d.toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300">
                      {DIFFICULTY_LABELS[entry.difficulty]}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {sirenLabel}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-200">
                      {entry.problemsSolved}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-rose-400">
                      {entry.wrongAttempts}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-cyan-300">
                      {entry.secondsToSilence}s
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
