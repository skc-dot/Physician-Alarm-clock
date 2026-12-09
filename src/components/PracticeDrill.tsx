import React, {useState} from 'react';
import {CheckCircle2, RefreshCw, XCircle} from 'lucide-react';
import {DifficultyLevel, MedicalMathProblem, MedicalSpecialty} from '../types/alarm';
import {DIFFICULTY_LABELS, SPECIALTY_LABELS} from '../utils/formatters';
import {generateMedicalMathProblem, isAnswerCorrect} from '../utils/medicalMath';

interface PracticeDrillProps {
  defaultDifficulty: DifficultyLevel;
  defaultSpecialty: MedicalSpecialty;
}

export const PracticeDrill: React.FC<PracticeDrillProps> = ({
  defaultDifficulty,
  defaultSpecialty,
}) => {
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [specialty, setSpecialty] = useState<MedicalSpecialty>(defaultSpecialty);
  const [problem, setProblem] = useState<MedicalMathProblem>(() =>
    generateMedicalMathProblem(defaultDifficulty, defaultSpecialty),
  );
  const [answerInput, setAnswerInput] = useState('');
  const [status, setStatus] = useState<'unanswered' | 'correct' | 'incorrect'>('unanswered');
  const [showSolution, setShowSolution] = useState(false);

  const loadNewProblem = (nextDiff = difficulty, nextSpec = specialty) => {
    setProblem(generateMedicalMathProblem(nextDiff, nextSpec, [problem.title]));
    setAnswerInput('');
    setStatus('unanswered');
    setShowSolution(false);
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;
    const ok = isAnswerCorrect(answerInput, problem);
    setStatus(ok ? 'correct' : 'incorrect');
    if (ok) {
      setShowSolution(true);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-50">
              Silent Practice Drill
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Sharpen bedside calculation speed without the siren active.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Practice acuity"
              value={difficulty}
              onChange={(e) => {
                const next = e.target.value as DifficultyLevel;
                setDifficulty(next);
                loadNewProblem(next, specialty);
              }}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS[d]}
                </option>
              ))}
            </select>

            <select
              aria-label="Practice specialty"
              value={specialty}
              onChange={(e) => {
                const next = e.target.value as MedicalSpecialty;
                setSpecialty(next);
                loadNewProblem(difficulty, next);
              }}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {(Object.keys(SPECIALTY_LABELS) as MedicalSpecialty[]).map((s) => (
                <option key={s} value={s}>
                  {SPECIALTY_LABELS[s]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => loadNewProblem()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#07090E] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Next Case
            </button>
          </div>
        </div>
      </div>

      {/* Case Card */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <div className="text-xs font-medium text-cyan-400">
          <span>{SPECIALTY_LABELS[problem.specialty]}</span>
          <span aria-hidden="true"> · </span>
          <span>{DIFFICULTY_LABELS[problem.difficulty]}</span>
        </div>
        <h3 className="mt-1 text-lg font-bold text-slate-100">{problem.title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-300">
          {problem.vignette}
        </p>

        <div className="my-5 grid grid-cols-2 gap-3 border-y border-slate-800 py-4 sm:grid-cols-4">
          {problem.labs.map((lab) => (
            <div
              key={lab.name}
              className="rounded-lg border border-slate-800 bg-[#07090E] px-3.5 py-2.5"
            >
              <div className="text-[11px] text-slate-400">{lab.name}</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-100">
                  {lab.value}
                </span>
                {lab.unit && (
                  <span className="font-mono text-xs text-slate-400">{lab.unit}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="text-base font-semibold text-amber-300">{problem.question}</p>
        <p className="mt-1 text-xs text-slate-400">
          Unit: <span className="font-mono text-slate-200">{problem.unit}</span>
          <span aria-hidden="true"> · </span>
          <span>{problem.roundingInstruction}</span>
        </p>

        <form onSubmit={handleCheck} className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <input
              type="text"
              inputMode="decimal"
              value={answerInput}
              onChange={(e) => {
                setStatus('unanswered');
                setAnswerInput(e.target.value.replace(/[^0-9.-]/g, ''));
              }}
              placeholder="Enter numeric value"
              className="min-h-[46px] w-full rounded-lg border border-slate-700 bg-[#07090E] py-2.5 pl-4 pr-16 font-mono text-lg font-semibold tabular-nums text-cyan-300 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
              {problem.unit}
            </span>
          </div>

          <button
            type="submit"
            className="min-h-[46px] rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap shrink-0"
          >
            Check Answer
          </button>

          <button
            type="button"
            onClick={() => setShowSolution((v) => !v)}
            className="min-h-[46px] rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {showSolution ? 'Hide Solution' : 'Show Solution'}
          </button>
        </form>

        {status === 'correct' && (
          <div className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Correct! Exact target: {problem.answer} {problem.unit}
            </span>
          </div>
        )}

        {status === 'incorrect' && (
          <div className="mt-4 flex items-center gap-2 text-sm font-medium text-rose-400">
            <XCircle className="h-4 w-4" />
            <span>
              Not quite — re-check unit conversions or reveal the worked solution below.
            </span>
          </div>
        )}

        {showSolution && (
          <div className="mt-5 rounded-lg border border-slate-800 bg-[#07090E] p-4">
            <p className="font-mono text-xs font-semibold text-cyan-300">
              Formula: {problem.formulaHint}
            </p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 font-mono text-xs text-slate-300">
              {problem.solutionSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
