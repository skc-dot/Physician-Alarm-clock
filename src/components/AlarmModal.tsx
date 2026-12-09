import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import {AlarmItem} from '../types/alarm';
import {DAY_SHORT} from '../utils/formatters';

interface AlarmModalProps {
  isOpen: boolean;
  editingAlarm: AlarmItem | null;
  onClose: () => void;
  onSave: (alarmData: {id?: string; time: string; label: string; days: number[]}) => void;
}

const PRESET_LABELS = [
  'Pre-Rounds',
  'Cross-Cover Nap',
  'Morning Sign-Out',
  'Code / Rapid Shift',
  'ICU Rounds',
];

export const AlarmModal: React.FC<AlarmModalProps> = ({
  isOpen,
  editingAlarm,
  onClose,
  onSave,
}) => {
  const [time, setTime] = useState('05:30');
  const [label, setLabel] = useState('Pre-Rounds');
  const [days, setDays] = useState<number[]>([]);

  useEffect(() => {
    if (editingAlarm) {
      setTime(editingAlarm.time);
      setLabel(editingAlarm.label);
      setDays(editingAlarm.days);
    } else {
      const now = new Date();
      now.setMinutes(now.getMinutes() + 30);
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setTime(`${hh}:${mm}`);
      setLabel('Call Room Wake-Up');
      setDays([]);
    }
  }, [editingAlarm, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (dayIdx: number) => {
    setDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort(),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: editingAlarm?.id,
      time,
      label: label.trim() || 'Resident Shift Alarm',
      days,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alarm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-[#0F141E] p-6 text-slate-100">
        <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
          <h2 id="alarm-modal-title" className="text-lg font-semibold tracking-tight">
            {editingAlarm ? 'Edit Shift Alarm' : 'New Shift Alarm'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="alarm-time-input" className="mb-2 block text-xs font-medium text-slate-400">
              Wake-Up Time (24-Hour)
            </label>
            <input
              id="alarm-time-input"
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#07090E] px-4 py-3 font-mono text-3xl font-semibold tabular-nums text-cyan-300 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="alarm-label-input" className="mb-2 block text-xs font-medium text-slate-400">
              Shift / Rotation Label
            </label>
            <input
              id="alarm-label-input"
              type="text"
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., MICU Pre-Rounds"
              className="w-full rounded-lg border border-slate-700 bg-[#07090E] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRESET_LABELS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLabel(preset)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                    label === preset
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Repeat Days</span>
              <button
                type="button"
                onClick={() => setDays([])}
                className="text-xs text-slate-400 underline-offset-4 hover:text-cyan-300 hover:underline"
              >
                One-time only
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_SHORT.map((day, idx) => {
                const active = days.includes(idx);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`flex h-11 items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-[#07090E] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0"
            >
              {editingAlarm ? 'Save Changes' : 'Arm Alarm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
