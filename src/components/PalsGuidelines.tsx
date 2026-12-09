import React, {useState} from 'react';

type PalsSection =
  | 'arrest'
  | 'bradycardia'
  | 'tachycardia'
  | 'post_rosc'
  | 'dosing';

const roundDose = (val: number, decimals = 2): string => {
  const f = Math.pow(10, decimals);
  return String(Math.round(val * f) / f);
};

const PALS_VITALS_BY_AGE = [
  {age: 'Neonate (< 28 d)', hr: '100–180', rr: '30–60', sbpLow: '< 60 mmHg'},
  {age: 'Infant (1–12 mo)', hr: '100–160', rr: '30–53', sbpLow: '< 70 mmHg'},
  {age: 'Toddler (1–3 yr)', hr: '90–150', rr: '22–37', sbpLow: '< 70 + (2 × Age)'},
  {age: 'Preschool (4–5 yr)', hr: '80–140', rr: '20–28', sbpLow: '< 70 + (2 × Age)'},
  {age: 'School Age (6–12 yr)', hr: '70–120', rr: '18–25', sbpLow: '< 70 + (2 × Age)'},
  {age: 'Adolescent (≥ 13 yr)', hr: '60–100', rr: '12–20', sbpLow: '< 90 mmHg'},
];

export const PalsGuidelines: React.FC = () => {
  const [section, setSection] = useState<PalsSection>('arrest');
  const [weightKg, setWeightKg] = useState<number>(16);

  const safeWeight = Math.max(1, Math.min(120, weightKg || 1));

  // Dynamic AHA PALS weight-based calculations with adult max caps
  const shock1J = Math.round(safeWeight * 2);
  const shock2J = Math.round(safeWeight * 4);
  const shockMaxJ = Math.min(200, Math.round(safeWeight * 10));
  const cardio1J = roundDose(safeWeight * 0.5, 1);
  const cardio1HighJ = Math.round(safeWeight * 1);
  const cardio2J = Math.round(safeWeight * 2);

  const epiMg = Math.min(1, Number((safeWeight * 0.01).toFixed(2)));
  const epiMl = Math.min(10, Number((safeWeight * 0.1).toFixed(1)));
  const amioMg = Math.min(300, Math.round(safeWeight * 5));
  const lidoMg = Math.min(100, Math.round(safeWeight * 1));
  const adeno1Mg = Math.min(6, Number((safeWeight * 0.1).toFixed(2)));
  const adeno2Mg = Math.min(12, Number((safeWeight * 0.2).toFixed(2)));
  const atropineMg = Math.min(0.5, Number((safeWeight * 0.02).toFixed(2)));
  const fluidBolusMl = Math.min(1000, Math.round(safeWeight * 20));
  const d10wMl = Math.min(250, Math.round(safeWeight * 5));
  const mgSo4G = Math.min(2, Number(((safeWeight * 25) / 1000).toFixed(2)));
  const mgSo4HighG = Math.min(2, Number(((safeWeight * 50) / 1000).toFixed(2)));

  const tabs: Array<{id: PalsSection; label: string}> = [
    {id: 'arrest', label: 'Pediatric Arrest'},
    {id: 'bradycardia', label: 'Bradycardia'},
    {id: 'tachycardia', label: 'Tachycardia'},
    {id: 'post_rosc', label: 'Post-ROSC & Vitals'},
    {id: 'dosing', label: 'Weight-Based Dosing'},
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Weight Calculator Ribbon */}
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-50">
              AHA PALS Clinical Guidelines
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Pediatric Advanced Life Support algorithms, age-specific vitals, and weight-calculated emergency doses.
            </p>
          </div>

          {/* Interactive Patient Weight Selector */}
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-[#07090E] px-4 py-2.5">
            <label htmlFor="pals-weight-input" className="text-xs font-medium text-slate-300">
              Patient Weight (kg):
            </label>
            <input
              id="pals-weight-input"
              type="number"
              min={1}
              max={120}
              step={0.5}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-20 rounded border border-slate-700 bg-[#0F141E] px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums text-cyan-300 focus:border-cyan-500 focus:outline-none"
            />
            <div className="flex gap-1">
              {[4, 10, 16, 25, 40].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWeightKg(preset)}
                  className={`min-h-[32px] rounded border px-2 font-mono text-[11px] transition-colors ${
                    weightKg === preset
                      ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset}kg
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Weight-Calculated Quick Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-5">
          <div>
            <p className="text-[11px] text-slate-400">Defib (2 / 4 J/kg)</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-rose-300">
              {shock1J} J → {shock2J} J
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Epi (0.01 mg/kg)</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-300">
              {epiMg} mg ({epiMl} mL)
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Amiodarone (5 mg/kg)</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-cyan-300">
              {amioMg} mg
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Fluid Bolus (20 mL/kg)</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-100">
              {fluidBolusMl} mL
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">D10W Bolus (5 mL/kg)</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-300">
              {d10wMl} mL
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5 rounded-lg bg-[#07090E] p-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                section === t.id
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'arrest' && (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
            <h3 className="text-base font-semibold text-slate-100">
              Pediatric High-Quality CPR Benchmarks
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Rate &amp; Depth</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  100–120 / min
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  &ge; 1/3 AP chest diameter (~1.5 in / 4 cm infants; ~2 in / 5 cm children).
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Compression : Ventilation</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  30:2 or 15:2
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  30:2 single rescuer; 15:2 when 2 rescuers present without advanced airway.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">With Advanced Airway</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  20–30 breaths/min
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  1 breath every 2–3 sec continuously without pausing chest compressions.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Defibrillation Energy</p>
                <p className="mt-1 font-mono text-lg font-bold text-rose-300">
                  2 → 4 → &ge;4 J/kg
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  For {safeWeight} kg: {shock1J} J, then {shock2J} J (max {shockMaxJ} J).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-rose-500/40 bg-[#0F141E] p-6">
              <p className="text-xs font-semibold text-rose-400">
                Branch A · Shockable Rhythms
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-100">
                Pediatric VF / Pulseless VT
              </h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
                <li>
                  <strong className="text-slate-100">Shock #1 (2 J/kg → {shock1J} J):</strong> Deliver immediately, then resume CPR for 2 min; obtain IV/IO access.
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check at 2 min:</strong> If VF/pVT persists, give{' '}
                  <strong className="text-rose-300">Shock #2 (4 J/kg → {shock2J} J)</strong>, resume CPR 2 min, and administer{' '}
                  <strong className="text-amber-300">Epinephrine 0.01 mg/kg ({epiMg} mg / {epiMl} mL)</strong> IV/IO q3–5m.
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check at 4 min:</strong> If refractory, deliver{' '}
                  <strong className="text-rose-300">Shock #3 (&ge; 4 J/kg, max 10 J/kg)</strong>, resume CPR 2 min, and give{' '}
                  <strong className="text-cyan-300">Amiodarone 5 mg/kg ({amioMg} mg)</strong> IV/IO bolus (repeat up to 3 total doses for refractory VF/pVT) or{' '}
                  <strong className="text-cyan-300">Lidocaine 1 mg/kg ({lidoMg} mg)</strong>.
                </li>
                <li>
                  <strong className="text-slate-100">Treat Reversible Causes:</strong> Check Hs &amp; Ts (especially hypoxia, hypovolemia, hypoglycemia, hyperkalemia, tension pneumothorax, toxins).
                </li>
              </ol>
            </div>

            <div className="rounded-xl border border-amber-500/40 bg-[#0F141E] p-6">
              <p className="text-xs font-semibold text-amber-400">
                Branch B · Non-Shockable Rhythms
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-100">
                Pediatric Asystole / PEA
              </h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
                <li>
                  <strong className="text-slate-100">CPR + Epinephrine ASAP:</strong> Begin immediate CPR (2 min cycles) and administer{' '}
                  <strong className="text-amber-300">Epinephrine 0.01 mg/kg ({epiMg} mg / {epiMl} mL)</strong> IV/IO as soon as access is obtained (earlier Epi improves survival in non-shockable pediatric arrest).
                </li>
                <li>
                  <strong className="text-slate-100">Repeat Epinephrine q3–5m:</strong> Continue 2-minute CPR cycles with compressor switch.
                </li>
                <li>
                  <strong className="text-slate-100">Consider Advanced Airway:</strong> Avoid excessive ventilation; give 1 breath every 2–3 seconds (20–30/min) with waveform capnography.
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check every 2 min:</strong> If shockable rhythm emerges, switch to Shockable branch. Check glucose early ({d10wMl} mL D10W if hypoglycemic).
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {section === 'bradycardia' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
          <h3 className="text-lg font-bold text-slate-100">
            Pediatric Bradycardia with a Pulse &amp; Poor Perfusion
          </h3>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              <strong className="text-slate-100">Support Airway &amp; Breathing FIRST:</strong> Hypoxia is the leading cause of pediatric bradycardia. Open airway, provide bag-mask ventilation with 100% O2 if needed, attach cardiac monitor &amp; pulse oximeter.
            </li>
            <li>
              <strong className="text-slate-100">Critical CPR Threshold (HR &lt; 60 bpm):</strong> If heart rate remains{' '}
              <span className="font-mono font-semibold text-rose-300">&lt; 60/min</span> with signs of poor perfusion (hypotension, AMS, shock) despite adequate oxygenation and ventilation,{' '}
              <strong className="text-rose-300">START CPR IMMEDIATELY</strong>.
            </li>
            <li>
              <strong className="text-slate-100">Epinephrine (First-Line Drug for Pediatric Bradycardia):</strong>{' '}
              <span className="font-mono text-amber-300">0.01 mg/kg ({epiMg} mg / {epiMl} mL of 0.1 mg/mL)</span> IV/IO every 3–5 minutes.
            </li>
            <li>
              <strong className="text-slate-100">Atropine (If Increased Vagal Tone or Primary AV Block):</strong>{' '}
              <span className="font-mono text-cyan-300">0.02 mg/kg ({atropineMg} mg)</span> IV/IO (max single dose 0.5 mg; may repeat once).
            </li>
            <li>
              <strong className="text-slate-100">Refractory Bradycardia:</strong> Consider transthoracic or transvenous pacing; search and treat Hs &amp; Ts (hypoxia, hypothermia, toxins, heart block).
            </li>
          </ol>
        </div>
      )}

      {section === 'tachycardia' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
          <h3 className="text-lg font-bold text-slate-100">
            Pediatric Tachycardia with a Pulse
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-rose-500/40 bg-[#07090E] p-5">
              <h4 className="text-sm font-semibold text-rose-300">
                Cardiopulmonary Compromise (Hypotension, AMS, Shock)
              </h4>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                <li>
                  <strong className="text-slate-100">Narrow or Wide Regular (SVT / Monomorphic VT):</strong>{' '}
                  If IV/IO access is already available for narrow SVT, a rapid dose of Adenosine may be attempted while setting up pads, otherwise do NOT delay{' '}
                  <strong className="text-rose-300">Synchronized Cardioversion</strong>.
                </li>
                <li className="font-mono text-amber-300">
                  1st Cardioversion: 0.5–1 J/kg ({cardio1J}–{cardio1HighJ} J) → 2nd: 2 J/kg ({cardio2J} J)
                </li>
                <li>Sedate if conscious when feasible without delaying cardioversion.</li>
              </ul>
            </div>

            <div className="rounded-lg border border-cyan-500/40 bg-[#07090E] p-5">
              <h4 className="text-sm font-semibold text-cyan-300">
                Adequate Perfusion (Stable) · Sinus Tach vs. SVT
              </h4>
              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
                <p>
                  <strong className="text-slate-100">Sinus Tachycardia vs. SVT:</strong> Sinus tach has P waves present, variable R-R, infant HR &lt; 220 bpm / child &lt; 180 bpm with compatible history (fever, dehydration, pain). SVT has absent/abnormal P waves, fixed R-R, infant HR &ge; 220 / child &ge; 180 bpm.
                </p>
                <p>
                  <strong className="text-slate-100">Narrow Stable SVT:</strong> Vagal maneuvers (ice to face avoiding airway obstruction in infants) →{' '}
                  <span className="font-mono text-amber-300">Adenosine 0.1 mg/kg ({adeno1Mg} mg, max 6 mg)</span> rapid IV push with 2-syringe flush →{' '}
                  <span className="font-mono text-amber-300">0.2 mg/kg ({adeno2Mg} mg, max 12 mg)</span>.
                </p>
                <p>
                  <strong className="text-slate-100">Wide Stable (&gt; 0.09 sec):</strong> Pediatric cardiology consult; consider Amiodarone 5 mg/kg ({amioMg} mg) IV over 20–60 min or Procainamide 15 mg/kg over 30–60 min (do NOT give both together).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'post_rosc' && (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
            <h3 className="text-lg font-bold text-slate-100">
              Pediatric Post-Cardiac Arrest Care Targets
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <h4 className="text-xs font-semibold text-cyan-300">
                  Oxygenation &amp; Ventilation
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Target <strong className="text-slate-100">SpO2 94–99%</strong> (wean FiO2 once stable to avoid hyperoxia) and normocapnia (<strong className="text-slate-100">PaCO2 35–45 mmHg</strong> unless chronic hypercapnia/pulmonary HTN).
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <h4 className="text-xs font-semibold text-cyan-300">
                  Hemodynamics &amp; Glucose
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Maintain SBP &ge; 5th percentile for age via <strong className="text-slate-100">20 mL/kg</strong> isotonic fluid boluses ({fluidBolusMl} mL) and Epinephrine/Norepinephrine infusions. Correct hypoglycemia immediately.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <h4 className="text-xs font-semibold text-cyan-300">
                  Temperature &amp; Neuro
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Maintain continuous core temperature monitoring. Prevent fever (&gt; 37.5°C) aggressively; consider TTM <strong className="text-slate-100">32–34°C</strong> or <strong className="text-slate-100">36–37.5°C</strong> and continuous EEG.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F141E]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="px-5 py-3.5 font-medium">Age Group</th>
                  <th className="px-5 py-3.5 font-medium">Awake Heart Rate</th>
                  <th className="px-5 py-3.5 font-medium">Respiratory Rate</th>
                  <th className="px-5 py-3.5 font-medium">Hypotension Threshold (SBP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {PALS_VITALS_BY_AGE.map((row) => (
                  <tr key={row.age} className="hover:bg-slate-800/25">
                    <td className="px-5 py-3 font-medium text-slate-100">{row.age}</td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-cyan-300">
                      {row.hr} bpm
                    </td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-300">
                      {row.rr} /min
                    </td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums text-rose-300">
                      {row.sbpLow}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'dosing' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F141E]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="px-5 py-3.5 font-medium">Intervention / Drug</th>
                <th className="px-5 py-3.5 font-medium">PALS Weight Rule</th>
                <th className="px-5 py-3.5 font-medium">Calculated for {safeWeight} kg</th>
                <th className="px-5 py-3.5 font-medium">Clinical Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Epinephrine (Arrest/Brady)</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">0.01 mg/kg (0.1 mL/kg of 0.1 mg/mL)</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{epiMg} mg ({epiMl} mL)</td>
                <td className="px-5 py-3 text-xs text-slate-400">Max single dose 1 mg (10 mL); repeat q3–5 min. ETT dose: 0.1 mg/kg (1 mg/mL).</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Amiodarone</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">5 mg/kg IV/IO bolus</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{amioMg} mg</td>
                <td className="px-5 py-3 text-xs text-slate-400">Max single bolus 300 mg; repeat up to 3 total doses in refractory VF/pVT.</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Lidocaine</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">1 mg/kg loading dose</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{lidoMg} mg</td>
                <td className="px-5 py-3 text-xs text-slate-400">Maintenance infusion: 20–50 mcg/kg/min.</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Adenosine (SVT)</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">1st: 0.1 mg/kg · 2nd: 0.2 mg/kg</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{adeno1Mg} mg → {adeno2Mg} mg</td>
                <td className="px-5 py-3 text-xs text-slate-400">Max 1st dose 6 mg, max 2nd dose 12 mg. Rapid IV push + 5–10 mL NS flush.</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Atropine (Vagal Brady)</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">0.02 mg/kg IV/IO</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{atropineMg} mg</td>
                <td className="px-5 py-3 text-xs text-slate-400">Max single dose 0.5 mg; repeat once if needed.</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Magnesium Sulfate (Torsades)</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">25–50 mg/kg IV/IO</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{mgSo4G}–{mgSo4HighG} g</td>
                <td className="px-5 py-3 text-xs text-slate-400">Max 2 g; give over 10–20 min (faster in pulseless Torsades).</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Dextrose (Hypoglycemia)</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">0.5–1 g/kg (D10W 5–10 mL/kg)</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{d10wMl} mL D10W</td>
                <td className="px-5 py-3 text-xs text-slate-400">Preferred concentration D10W in infants/young children to avoid hyperosmolarity.</td>
              </tr>
              <tr className="hover:bg-slate-800/25">
                <td className="px-5 py-3 font-semibold text-cyan-300">Isotonic Fluid Bolus</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-300">20 mL/kg NS or LR</td>
                <td className="px-5 py-3 font-mono text-xs font-bold text-amber-300">{fluidBolusMl} mL</td>
                <td className="px-5 py-3 text-xs text-slate-400">Reassess lung sounds &amp; hepatomegaly after each bolus; use 10 mL/kg in cardiogenic shock/DKA.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
