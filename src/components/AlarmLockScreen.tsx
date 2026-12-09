import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AlertTriangle, CheckCircle2, Delete, FileText, HelpCircle, VolumeX} from 'lucide-react';
import {AlarmSettings, MedicalMathProblem} from '../types/alarm';
import {alarmAudio} from '../utils/alarmAudio';
import {DIFFICULTY_LABELS, SPECIALTY_LABELS} from '../utils/formatters';
import {generateMedicalMathProblem, isAnswerCorrect} from '../utils/medicalMath';

interface AlarmLockScreenProps {
  alarmLabel: string;
  triggeredAtMs: number;
  settings: AlarmSettings;
  onComplete: (stats: {
    problemsSolved: number;
    wrongAttempts: number;
    secondsToSilence: number;
    lastFormula: string;
  }) => void;
}

export const AlarmLockScreen: React.FC<AlarmLockScreenProps> = ({
  alarmLabel,
  triggeredAtMs,
  settings,
  onComplete,
}) => {
  const [problemIndex, setProblemIndex] = useState(0);
  const [solvedTitles, setSolvedTitles] = useState<string[]>([]);
  const [problem, setProblem] = useState<MedicalMathProblem>(() =>
    generateMedicalMathProblem(settings.difficulty, settings.specialty),
  );
  const [inputValue, setInputValue] = useState('');
  const [wrongAttemptsOnCurrent, setWrongAttemptsOnCurrent] = useState(0);
  const [totalWrongAttempts, setTotalWrongAttempts] = useState(0);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchText, setScratchText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(new Array(16).fill(18));

  const inputRef = useRef<HTMLInputElement>(null);

  // Elapsed ring timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - triggeredAtMs) / 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [triggeredAtMs]);

  // Live audio waveform bars from Web Audio AnalyserNode
  useEffect(() => {
    let rafId = 0;
    const buffer = new Uint8Array(new ArrayBuffer(32));
    const tick = () => {
      const hasData = alarmAudio.getAnalyserData(buffer);
      if (hasData) {
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const val = buffer[i] ?? 0;
          bars.push(Math.max(12, Math.min(100, Math.round((val / 255) * 100))));
        }
        setAudioLevels(bars);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const triggerShake = useCallback(() => {
    setShake(false);
    window.requestAnimationFrame(() => setShake(true));
  }, []);

  const handleSubmit = useCallback(() => {
    if (!inputValue.trim()) {
      setFeedbackError(`Enter a numeric value in ${problem.unit}.`);
      triggerShake();
      return;
    }

    if (isAnswerCorrect(inputValue, problem)) {
      const nextSolvedCount = problemIndex + 1;
      if (nextSolvedCount >= settings.problemsRequired) {
        alarmAudio.stopAlarm();
        alarmAudio.playDismissalChime();
        const secondsToSilence = Math.max(
          1,
          Math.round((Date.now() - triggeredAtMs) / 1000),
        );
        onComplete({
          problemsSolved: settings.problemsRequired,
          wrongAttempts: totalWrongAttempts,
          secondsToSilence,
          lastFormula: `${problem.title}: ${problem.solutionSteps[problem.solutionSteps.length - 1]}`,
        });
      } else {
        alarmAudio.playStepSolvedChime();
        const nextTitles = [...solvedTitles, problem.title];
        setSolvedTitles(nextTitles);
        setProblemIndex(nextSolvedCount);
        setProblem(
          generateMedicalMathProblem(
            settings.difficulty,
            settings.specialty,
            nextTitles,
          ),
        );
        setInputValue('');
        setWrongAttemptsOnCurrent(0);
        setFeedbackError(null);
        setShowHint(false);
        setScratchText('');
      }
    } else {
      alarmAudio.playErrorBuzz();
      setWrongAttemptsOnCurrent((n) => n + 1);
      setTotalWrongAttempts((n) => n + 1);
      setFeedbackError(
        `Incorrect calculation. Check units (${problem.unit}) and ${problem.roundingInstruction.toLowerCase()}.`,
      );
      triggerShake();
    }
  }, [
    inputValue,
    onComplete,
    problem,
    problemIndex,
    settings.difficulty,
    settings.problemsRequired,
    settings.specialty,
    solvedTitles,
    totalWrongAttempts,
    triggeredAtMs,
    triggerShake,
  ]);

  const appendKey = (char: string) => {
    setFeedbackError(null);
    setInputValue((prev) => {
      if (char === '.' && prev.includes('.')) return prev;
      if (char === '-') {
        return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
      }
      if (prev.length >= 10) return prev;
      return prev + char;
    });
  };

  const handleBackspace = () => {
    setFeedbackError(null);
    setInputValue((prev) => prev.slice(0, -1));
  };

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleManualSilence = useCallback(() => {
    alarmAudio.stopAlarm();
    alarmAudio.playDismissalChime();
    const secondsToSilence = Math.max(
      1,
      Math.round((Date.now() - triggeredAtMs) / 1000),
    );
    onComplete({
      problemsSolved: problemIndex,
      wrongAttempts: totalWrongAttempts,
      secondsToSilence,
      lastFormula:
        settings.problemsRequired === 0
          ? 'No math lock enabled — silenced directly.'
          : 'Silenced manually via Silence Alarm override.',
    });
  }, [onComplete, problemIndex, settings.problemsRequired, totalWrongAttempts, triggeredAtMs]);

  const canRevealHint =
    settings.allowHintAfterFailures && wrongAttemptsOnCurrent >= 2;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#07090E] text-slate-100"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lock-alarm-heading"
    >
      {/* Top Emergency Alarm Header Bar */}
      <div className="border-b-2 border-rose-500 bg-rose-950/50 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <h1
                id="lock-alarm-heading"
                className="text-base font-bold tracking-tight text-white sm:text-lg"
              >
                Alarm Active — {alarmLabel}
              </h1>
              <p className="text-xs text-rose-200/80">
                {settings.problemsRequired === 0
                  ? 'Standard alarm active (no math lock)'
                  : 'Solve clinical calculation or use Silence button if urgent'}
                <span aria-hidden="true"> · </span>
                Ringing{' '}
                <span className="font-mono font-semibold tabular-nums text-white">
                  {formatElapsed(elapsedSec)}
                </span>
              </p>
            </div>
          </div>

          {/* Live Audio Output Meter + Progress + Emergency Silence Button */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-7 items-end gap-1" aria-hidden="true">
              {audioLevels.map((lvl, idx) => (
                <div
                  key={idx}
                  className="w-1 rounded-t bg-rose-400 transition-[height] duration-75"
                  style={{height: `${lvl}%`}}
                />
              ))}
            </div>

            {settings.problemsRequired > 0 && (
              <div className="text-right">
                <p className="font-mono text-xs font-semibold tabular-nums text-rose-200">
                  Problem {problemIndex + 1} / {settings.problemsRequired}
                </p>
                <div className="mt-1 flex gap-1.5">
                  {Array.from({length: settings.problemsRequired}).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 w-8 rounded-full ${
                        idx < problemIndex
                          ? 'bg-emerald-400'
                          : idx === problemIndex
                            ? 'bg-amber-400'
                            : 'bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleManualSilence}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-rose-300/40 bg-rose-900/60 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-800 whitespace-nowrap shrink-0"
            >
              <VolumeX className="h-4 w-4" />
              Silence Alarm
            </button>
          </div>
        </div>
      </div>

      {/* Main Solving Console or Instant Silence Card */}
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-6 sm:px-8">
        {settings.problemsRequired === 0 ? (
          <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-xl border border-slate-800 bg-[#0F141E] p-8 text-center">
            <p className="text-xs font-medium text-rose-400">Alarm Ringing</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-50">
              {alarmLabel}
            </h2>
            <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-cyan-300">
              {formatElapsed(elapsedSec)}
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Medical math lock is set to None. Tap below to silence the siren immediately.
            </p>
            <button
              type="button"
              onClick={handleManualSilence}
              className="mt-6 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-6 py-3 text-base font-bold text-white transition-colors hover:bg-rose-500 active:scale-[0.99]"
            >
              <VolumeX className="h-5 w-5" />
              Silence Alarm
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Clinical Case & Lab Values */}
          <div className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-[#0F141E] p-6 lg:col-span-7">
            <div>
              <div className="mb-1.5 text-xs font-medium text-cyan-400">
                <span>{SPECIALTY_LABELS[problem.specialty]}</span>
                <span aria-hidden="true"> · </span>
                <span>{DIFFICULTY_LABELS[problem.difficulty]}</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-50">
                {problem.title}
              </h2>
            </div>

            <p className="text-[15px] leading-relaxed text-slate-300">
              {problem.vignette}
            </p>

            {/* Structured Tabular Labs */}
            <div className="grid grid-cols-2 gap-3 border-y border-slate-800 py-4 sm:grid-cols-3">
              {problem.labs.map((lab) => (
                <div
                  key={lab.name}
                  className="rounded-lg border border-slate-800 bg-[#07090E] px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                    <span className="truncate">{lab.name}</span>
                    {lab.flag && lab.flag !== 'N' && (
                      <span
                        className={`font-mono font-bold ${
                          lab.flag === 'C'
                            ? 'text-rose-400'
                            : lab.flag === 'H'
                              ? 'text-amber-400'
                              : 'text-cyan-400'
                        }`}
                      >
                        {lab.flag === 'C'
                          ? 'CRIT'
                          : lab.flag === 'H'
                            ? 'HIGH'
                            : 'LOW'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-mono text-lg font-semibold tabular-nums text-slate-100">
                      {lab.value}
                    </span>
                    {lab.unit && (
                      <span className="font-mono text-xs text-slate-400">
                        {lab.unit}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Question Prompt */}
            <div>
              <p className="text-base font-semibold text-amber-300">
                {problem.question}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Expected Unit:{' '}
                <span className="font-mono font-semibold text-slate-200">
                  {problem.unit}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{problem.roundingInstruction}</span>
              </p>
            </div>

            {/* Scratchpad & Conditional Hint Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowScratchpad((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
              >
                <FileText className="h-3.5 w-3.5" />
                {showScratchpad ? 'Hide Scratchpad' : 'Open Scratchpad'}
              </button>

              {canRevealHint && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  {showHint ? 'Hide Formula Hint' : 'Reveal Formula Hint'}
                </button>
              )}
            </div>

            {showHint && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 font-mono text-xs text-amber-200">
                {problem.formulaHint}
              </div>
            )}

            {showScratchpad && (
              <div>
                <label htmlFor="alarm-scratchpad" className="mb-1 block text-xs text-slate-400">
                  Mental Math Scratchpad
                </label>
                <textarea
                  id="alarm-scratchpad"
                  rows={3}
                  value={scratchText}
                  onChange={(e) => setScratchText(e.target.value)}
                  placeholder="Jot intermediate steps here (no calculator)..."
                  className="w-full rounded-lg border border-slate-700 bg-[#07090E] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Right 5 cols: Numeric Keypad & Submission */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0F141E] p-6 lg:col-span-5">
            <div>
              <label
                htmlFor="medical-math-answer"
                className="mb-2 block text-xs font-medium text-slate-400"
              >
                Calculated Answer ({problem.unit})
              </label>

              <div className={`relative ${shake ? 'animate-shake' : ''}`}>
                <input
                  ref={inputRef}
                  id="medical-math-answer"
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  value={inputValue}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/[^0-9.-]/g, '');
                    setFeedbackError(null);
                    setInputValue(filtered);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="0.0"
                  className="w-full rounded-lg border border-slate-700 bg-[#07090E] py-4 pl-4 pr-20 font-mono text-3xl font-bold tabular-nums text-cyan-300 placeholder:text-slate-700 focus:border-cyan-500 focus:outline-none"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-slate-400">
                  {problem.unit}
                </span>
              </div>

              {feedbackError && (
                <p className="mt-2.5 text-xs font-medium text-rose-400" role="alert">
                  {feedbackError}
                </p>
              )}
            </div>

            {/* Tactile Bedside Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '-'].map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => appendKey(key)}
                    className="flex min-h-[54px] items-center justify-center rounded-lg border border-slate-800 bg-[#07090E] font-mono text-xl font-semibold text-slate-100 transition-colors hover:border-slate-700 hover:bg-slate-800 active:scale-[0.98]"
                  >
                    {key}
                  </button>
                ),
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleBackspace}
                className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#07090E] text-sm font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800"
                aria-label="Backspace"
              >
                <Delete className="h-4 w-4" />
                Del
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedbackError(null);
                  setInputValue('');
                }}
                className="flex min-h-[50px] items-center justify-center rounded-lg border border-slate-800 bg-[#07090E] text-sm font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 active:scale-[0.98]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Submit
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
