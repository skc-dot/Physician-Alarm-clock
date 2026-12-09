import React, {useState} from 'react';
import {MedicalSpecialty} from '../types/alarm';
import {SPECIALTY_LABELS} from '../utils/formatters';
import {CLINICAL_FORMULAS} from '../utils/medicalMath';

export const FormulaReference: React.FC = () => {
  const [filter, setFilter] = useState<MedicalSpecialty>('all');

  const visibleFormulas =
    filter === 'all'
      ? CLINICAL_FORMULAS
      : CLINICAL_FORMULAS.filter((f) => f.specialty === filter);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">
          Clinical Formula Reference
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Equations tested during alarm lockouts. Review before turning in for call-room rest.
        </p>

        {/* Interactive Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-1.5 rounded-lg bg-[#07090E] p-1.5">
          {(Object.keys(SPECIALTY_LABELS) as MedicalSpecialty[]).map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => setFilter(spec)}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === spec
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              {SPECIALTY_LABELS[spec]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleFormulas.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0F141E] p-5"
          >
            <div>
              <p className="text-xs font-medium text-cyan-400">
                {SPECIALTY_LABELS[item.specialty]}
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-100">
                {item.name}
              </h3>

              <div className="mt-3 rounded-lg border border-slate-800 bg-[#07090E] p-3 font-mono text-xs leading-relaxed text-amber-300">
                {item.equation}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                {item.variables}
              </p>
            </div>

            <p className="mt-4 border-t border-slate-800/80 pt-3 text-xs leading-relaxed text-slate-400">
              Clinical pearl: {item.clinicalPearl}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
};
