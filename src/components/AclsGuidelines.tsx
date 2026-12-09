import React, {useState} from 'react';

type AclsSection =
  | 'arrest'
  | 'post_rosc'
  | 'bradycardia'
  | 'tachycardia'
  | 'pharmacology';

const ACLS_DRUGS = [
  {
    drug: 'Epinephrine',
    indication: 'Cardiac Arrest (VF/pVT, PEA, Asystole)',
    dose: '1 mg IV/IO every 3–5 minutes',
    notes: 'Follow each dose with 20 mL saline flush and elevate extremity. For bradycardia/shock infusion: 2–10 mcg/min.',
  },
  {
    drug: 'Amiodarone',
    indication: 'Refractory VF / pulseless VT',
    dose: '1st: 300 mg IV/IO bolus · 2nd: 150 mg IV/IO',
    notes: 'Administer after 3rd shock (if refractory). For stable wide-complex tachycardia: 150 mg IV over 10 min.',
  },
  {
    drug: 'Lidocaine',
    indication: 'Refractory VF / pVT (alternative to Amiodarone)',
    dose: '1st: 1–1.5 mg/kg IV/IO · Subsequent: 0.5–0.75 mg/kg q5–10m',
    notes: 'Maximum cumulative loading dose: 3 mg/kg.',
  },
  {
    drug: 'Atropine',
    indication: 'Symptomatic Bradycardia',
    dose: '1 mg IV bolus every 3–5 minutes (Max total: 3 mg)',
    notes: 'Ineffective for Mobitz Type II AV block or 3rd-degree AV block with wide escape; proceed to pacing/pressors.',
  },
  {
    drug: 'Adenosine',
    indication: 'Stable Narrow Regular Tachycardia (SVT)',
    dose: '1st: 6 mg rapid IV push · 2nd: 12 mg rapid IV push',
    notes: 'Use proximal large-bore IV with immediate 20 mL saline flush. Contraindicated in irregular wide-complex rhythms.',
  },
  {
    drug: 'Dopamine',
    indication: 'Refractory Symptomatic Bradycardia / Shock',
    dose: '5–20 mcg/kg/min continuous IV infusion',
    notes: 'Titrate to clinical perfusion/MAP; correct hypovolemia before initiating.',
  },
  {
    drug: 'Magnesium Sulfate',
    indication: 'Torsades de Pointes (Polymorphic VT + prolonged QT)',
    dose: '1–2 g IV/IO diluted in 10 mL D5W over 5–20 min (push in arrest)',
    notes: 'Also indicated in suspected severe hypomagnesemia.',
  },
  {
    drug: 'Calcium Chloride (10%)',
    indication: 'Hyperkalemia, Hypocalcemia, CCB Toxicity',
    dose: '1 g (10 mL of 10%) IV/IO over 2–5 min',
    notes: 'Prefer central line if non-arrest; contains 3× elemental calcium compared to Calcium Gluconate.',
  },
];

export const AclsGuidelines: React.FC = () => {
  const [section, setSection] = useState<AclsSection>('arrest');

  const tabs: Array<{id: AclsSection; label: string}> = [
    {id: 'arrest', label: 'Cardiac Arrest'},
    {id: 'post_rosc', label: 'Post-ROSC Care'},
    {id: 'bradycardia', label: 'Bradycardia'},
    {id: 'tachycardia', label: 'Tachycardia'},
    {id: 'pharmacology', label: 'ACLS Drug Dosing'},
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-50">
          AHA ACLS Clinical Guidelines
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Adult resuscitation algorithms, defibrillation energy targets, and emergency pharmacology reference.
        </p>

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
          {/* High-Quality CPR Quality Metrics */}
          <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
            <h3 className="text-base font-semibold text-slate-100">
              High-Quality CPR Benchmarks
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Compression Rate & Depth</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  100–120 / min
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Depth &ge; 2 in (5 cm), allow complete chest recoil.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Pause & Fraction</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  Pause &lt; 10s
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Target Chest Compression Fraction (CCF) &gt; 80%; rotate every 2 min.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Ventilation</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  30:2 or 10 / min
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  With advanced airway: 1 breath every 6 sec (10/min), no pauses.
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="text-xs text-slate-400">Waveform Capnography</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-300">
                  ETCO2 &gt;= 10 mmHg
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  ETCO2 &lt; 10 mmHg: improve CPR quality. Abrupt spike &gt; 35–40: suspect ROSC.
                </p>
              </div>
            </div>
          </div>

          {/* Two-Branch Arrest Pathway */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-rose-500/40 bg-[#0F141E] p-6">
              <p className="text-xs font-semibold text-rose-400">
                Branch A · Shockable Rhythms
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-100">
                Ventricular Fibrillation (VF) / Pulseless VT
              </h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
                <li>
                  <strong className="text-slate-100">Shock #1 Immediately:</strong> Biphasic
                  manufacturer dose (120–200 J; default 200 J if unknown). Resume CPR immediately for 2 minutes; establish IV/IO access.
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check at 2 min:</strong> If VF/pVT persists,
                  deliver <strong className="text-rose-300">Shock #2</strong>, resume CPR 2 min, and give{' '}
                  <strong className="text-amber-300">Epinephrine 1 mg IV/IO</strong> (repeat every 3–5 min).
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check at 4 min:</strong> If VF/pVT persists,
                  deliver <strong className="text-rose-300">Shock #3</strong>, resume CPR 2 min, and give{' '}
                  <strong className="text-cyan-300">Amiodarone 300 mg IV/IO</strong> (or Lidocaine 1–1.5 mg/kg) + treat reversible causes.
                </li>
                <li>
                  <strong className="text-slate-100">Subsequent Cycles:</strong> Continue 2-min CPR + shocks; give 2nd{' '}
                  <strong className="text-cyan-300">Amiodarone 150 mg</strong> after Shock #5 if refractory.
                </li>
              </ol>
            </div>

            <div className="rounded-xl border border-amber-500/40 bg-[#0F141E] p-6">
              <p className="text-xs font-semibold text-amber-400">
                Branch B · Non-Shockable Rhythms
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-100">
                Asystole / Pulseless Electrical Activity (PEA)
              </h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
                <li>
                  <strong className="text-slate-100">Immediate CPR (2 min):</strong> Do NOT defibrillate.
                  Establish IV/IO access during ongoing compressions.
                </li>
                <li>
                  <strong className="text-slate-100">Epinephrine 1 mg IV/IO ASAP:</strong> Administer as soon
                  as access is secured, then repeat every <strong className="text-amber-300">3–5 minutes</strong>.
                </li>
                <li>
                  <strong className="text-slate-100">Treat Reversible Causes (Hs & Ts):</strong> Especially
                  hypovolemia, hypoxia, hyperkalemia, acidosis, tension pneumothorax, tamponade, and PE/MI.
                </li>
                <li>
                  <strong className="text-slate-100">Rhythm Check every 2 min:</strong> If rhythm converts
                  to VF/pVT, immediately cross over to the Shockable pathway. If organized rhythm with pulse, start Post-ROSC care.
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {section === 'post_rosc' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
          <h3 className="text-lg font-bold text-slate-100">
            Immediate Post-Cardiac Arrest Care (ROSC)
          </h3>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
              <h4 className="text-sm font-semibold text-cyan-300">
                1. Airway & Oxygenation / Ventilation
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                <li>Confirm ETT placement with waveform capnography.</li>
                <li>Titrate FiO2 down once reliable reading obtained to target <strong className="text-slate-100">SpO2 92–98%</strong> (avoid hyperoxia).</li>
                <li>Start at 10 breaths/min; target normocapnia <strong className="text-slate-100">PaCO2 35–45 mmHg</strong>.</li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
              <h4 className="text-sm font-semibold text-cyan-300">
                2. Hemodynamic Optimization
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                <li>Maintain <strong className="text-slate-100">SBP &gt;= 90 mmHg</strong> and <strong className="text-slate-100">MAP &gt;= 65 mmHg</strong>.</li>
                <li>Crystalloid bolus (1–2 L) if hypovolemic, plus vasopressor infusion (Norepinephrine or Epinephrine 2–10 mcg/min).</li>
                <li>Avoid hypotension; even brief hypotension worsens secondary brain injury.</li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
              <h4 className="text-sm font-semibold text-cyan-300">
                3. Cardiac & Etiologic Workup
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                <li>Obtain immediate <strong className="text-slate-100">12-lead ECG</strong>.</li>
                <li>Emergent coronary angiography / PCI if STEMI, cardiogenic shock, or unstable electrical storm.</li>
                <li>Point-of-care ultrasound, ABG/lactate, electrolytes, and chest radiograph.</li>
              </ul>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
              <h4 className="text-sm font-semibold text-cyan-300">
                4. Targeted Temperature & Neuro Care
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                <li>If patient does not follow commands, initiate temperature control (<strong className="text-slate-100">32–37.5°C</strong>) for at least 24 hours; aggressively prevent fever.</li>
                <li>Avoid early neuroprognostication before 72 hours post-rewarming.</li>
                <li>Continuous EEG monitoring if comatose to detect subclinical status epilepticus.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {section === 'bradycardia' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
          <h3 className="text-lg font-bold text-slate-100">
            Adult Bradycardia with a Pulse (HR &lt; 50 bpm)
          </h3>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
            <li>
              <strong className="text-slate-100">Support ABCs & Monitor:</strong> Maintain patent airway,
              give O2 if hypoxemic, cardiac monitor, BP, SpO2, IV access, 12-lead ECG. Identify reversible causes (beta-blocker/CCB toxicity, hyperkalemia, inferior MI, hypoxia).
            </li>
            <li>
              <strong className="text-slate-100">Assess for Instability:</strong> Hypotension, acute altered mental
              status, signs of shock, ischemic chest discomfort, or acute heart failure? If stable, monitor and observe.
            </li>
            <li>
              <strong className="text-slate-100">First-Line Drug:</strong>{' '}
              <span className="font-mono text-amber-300">Atropine 1 mg IV bolus</span>, repeat every 3–5 minutes up to a{' '}
              <span className="font-mono text-amber-300">maximum total of 3 mg</span>. (Do not delay pacing in high-degree Mobitz II / 3rd-degree AV block.)
            </li>
            <li>
              <strong className="text-slate-100">If Atropine Ineffective (choose one):</strong>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-300">
                <li><strong className="text-cyan-300">Transcutaneous Pacing</strong> (confirm mechanical capture + provide analgesia/sedation).</li>
                <li><strong className="text-cyan-300">Dopamine IV infusion:</strong> 5–20 mcg/kg/min.</li>
                <li><strong className="text-cyan-300">Epinephrine IV infusion:</strong> 2–10 mcg/min.</li>
              </ul>
            </li>
            <li>
              <strong className="text-slate-100">Consult Cardiology:</strong> Prepare for transvenous pacing.
            </li>
          </ol>
        </div>
      )}

      {section === 'tachycardia' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F141E] p-6">
          <h3 className="text-lg font-bold text-slate-100">
            Adult Tachycardia with a Pulse (Typically HR &gt;= 150 bpm)
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-rose-500/40 bg-[#07090E] p-5">
              <h4 className="text-sm font-semibold text-rose-300">
                Unstable Tachycardia -&gt; Synchronized Cardioversion
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                Signs: Hypotension, AMS, shock, ischemic chest pain, acute pulmonary edema. Sedate if awake without delaying shock.
              </p>
              <ul className="mt-3 space-y-2 font-mono text-xs text-slate-200">
                <li>Narrow regular (SVT / Flutter): 50–100 J</li>
                <li>Narrow irregular (AFib): 120–200 J biphasic</li>
                <li>Wide regular (Monomorphic VT): 100 J</li>
                <li>Wide irregular (Polymorphic VT): Unsynchronized Defib dose!</li>
              </ul>
            </div>

            <div className="rounded-lg border border-cyan-500/40 bg-[#07090E] p-5">
              <h4 className="text-sm font-semibold text-cyan-300">
                Stable Tachycardia -&gt; QRS Width Classification
              </h4>
              <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-300">
                <div>
                  <p className="font-semibold text-slate-100">Narrow Complex (&lt; 0.12 sec):</p>
                  <p>
                    1. Vagal maneuvers (modified Valsalva). 2. If regular: <strong className="text-amber-300">Adenosine 6 mg</strong> rapid IV push, then <strong className="text-amber-300">12 mg</strong>. 3. Beta-blocker or diltiazem/verapamil (avoid in pre-excitation/WPW).
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-100">Wide Complex (&gt;= 0.12 sec):</p>
                  <p>
                    Obtain 12-lead ECG &amp; expert consult. Consider <strong className="text-amber-300">Adenosine</strong> ONLY if regular and monomorphic. Antiarrhythmic infusion options: <strong className="text-cyan-300">Procainamide</strong> 20–50 mg/min (max 17 mg/kg), <strong className="text-cyan-300">Amiodarone</strong> 150 mg over 10 min, or <strong className="text-cyan-300">Sotalol</strong> 100 mg over 5 min.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'pharmacology' && (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0F141E]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="px-5 py-3.5 font-medium">Medication</th>
                <th className="px-5 py-3.5 font-medium">ACLS Indication</th>
                <th className="px-5 py-3.5 font-medium">Adult Dosing</th>
                <th className="px-5 py-3.5 font-medium">Bedside Pearls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {ACLS_DRUGS.map((row) => (
                <tr key={row.drug} className="align-top hover:bg-slate-800/25">
                  <td className="px-5 py-3.5 font-semibold text-cyan-300 whitespace-nowrap">
                    {row.drug}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-200">{row.indication}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-amber-300">{row.dose}</td>
                  <td className="px-5 py-3.5 text-xs leading-relaxed text-slate-400">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
