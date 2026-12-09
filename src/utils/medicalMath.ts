import {
  DifficultyLevel,
  FormulaReferenceItem,
  MedicalMathProblem,
  MedicalSpecialty,
} from '../types/alarm';

const randInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const roundTo = (val: number, decimals: number): number => {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
};

let uidCounter = 1;
const nextId = (prefix: string) => `${prefix}_${Date.now()}_${uidCounter++}`;

// 1. Norepinephrine / Epinephrine Weight-Based Drip (mcg/kg/min -> mL/hr)
function genPressorRate(difficulty: DifficultyLevel): MedicalMathProblem {
  const weight = randInt(58, 112);
  const bagMg = difficulty === 'intern' ? pick([4, 8]) : pick([4, 8, 16]);
  const bagVol = 250;
  const concMcgPerMl = (bagMg * 1000) / bagVol;
  const doseMcgKgMin =
    difficulty === 'intern'
      ? pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3])
      : roundTo(randInt(6, 38) / 100, 2);

  const mcgPerHr = doseMcgKgMin * weight * 60;
  const mlPerHr = roundTo(mcgPerHr / concMcgPerMl, 1);

  return {
    id: nextId('pressor'),
    title: 'Vasopressor Infusion Pump Rate',
    specialty: 'critical_care',
    difficulty,
    vignette: `A ${weight} kg patient in septic shock requires norepinephrine titration. Pharmacy supplies a standard bag containing ${bagMg} mg of norepinephrine in ${bagVol} mL D5W.`,
    labs: [
      {name: 'Patient Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Bag Content', value: `${bagMg} mg / ${bagVol} mL`},
      {name: 'Ordered Dose', value: `${doseMcgKgMin}`, unit: 'mcg/kg/min'},
    ],
    question: 'At what rate (mL/hr) must the infusion pump be programmed?',
    unit: 'mL/hr',
    roundingInstruction: 'Round to 1 decimal place',
    answer: mlPerHr,
    tolerance: 0.2,
    formulaHint:
      'Rate (mL/hr) = [Dose (mcg/kg/min) × Weight (kg) × 60] ÷ Concentration (mcg/mL)',
    solutionSteps: [
      `Convert bag concentration: (${bagMg} mg × 1000 mcg/mg) ÷ ${bagVol} mL = ${concMcgPerMl} mcg/mL.`,
      `Calculate hourly mcg demand: ${doseMcgKgMin} mcg/kg/min × ${weight} kg × 60 min/hr = ${roundTo(mcgPerHr, 2)} mcg/hr.`,
      `Divide by concentration: ${roundTo(mcgPerHr, 2)} ÷ ${concMcgPerMl} = ${roundTo(mcgPerHr / concMcgPerMl, 2)} → ${mlPerHr} mL/hr.`,
    ],
  };
}

// 2. Reverse Infusion Verification (mL/hr -> mcg/kg/min)
function genReverseDobutamine(difficulty: DifficultyLevel): MedicalMathProblem {
  const weight = randInt(60, 105);
  const bagMg = pick([250, 500]);
  const bagVol = 250;
  const concMcgPerMl = (bagMg * 1000) / bagVol;
  const pumpRate = difficulty === 'intern' ? pick([10, 15, 20, 25, 30]) : randInt(11, 34);

  const mcgPerMin = (pumpRate * concMcgPerMl) / 60;
  const dose = roundTo(mcgPerMin / weight, 2);

  return {
    id: nextId('dobutamine'),
    title: 'Reverse Inotrope Dose Verification',
    specialty: 'critical_care',
    difficulty,
    vignette: `On ICU sign-out, a ${weight} kg cardiogenic shock patient has dobutamine running at ${pumpRate} mL/hr. The infusion bag is labeled ${bagMg} mg in ${bagVol} mL D5W.`,
    labs: [
      {name: 'Patient Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Pump Rate', value: `${pumpRate}`, unit: 'mL/hr'},
      {name: 'Bag Concentration', value: `${bagMg} mg / ${bagVol} mL`},
    ],
    question: 'What exact dose (mcg/kg/min) is the patient currently receiving?',
    unit: 'mcg/kg/min',
    roundingInstruction: 'Round to 2 decimal places',
    answer: dose,
    tolerance: 0.08,
    formulaHint:
      'Dose (mcg/kg/min) = [Rate (mL/hr) × Concentration (mcg/mL)] ÷ [60 × Weight (kg)]',
    solutionSteps: [
      `Concentration: (${bagMg} × 1000) ÷ ${bagVol} = ${concMcgPerMl} mcg/mL.`,
      `Total mcg/min delivered: (${pumpRate} mL/hr × ${concMcgPerMl} mcg/mL) ÷ 60 = ${roundTo(mcgPerMin, 2)} mcg/min.`,
      `Divide by patient weight: ${roundTo(mcgPerMin, 2)} ÷ ${weight} kg = ${dose} mcg/kg/min.`,
    ],
  };
}

// 3. DKA Corrected Sodium (Katz 1.6 formula)
function genCorrectedSodium(difficulty: DifficultyLevel): MedicalMathProblem {
  const measuredNa = randInt(122, 134);
  const glucose = difficulty === 'intern' ? randInt(4, 9) * 100 : randInt(420, 960);
  const k = roundTo(randInt(44, 61) / 10, 1);
  const hco3 = randInt(7, 14);
  const correctedNa = roundTo(measuredNa + 0.016 * (glucose - 100), 1);

  return {
    id: nextId('dka_na'),
    title: 'DKA Corrected Serum Sodium',
    specialty: 'acid_base',
    difficulty,
    vignette: `A patient presents with diabetic ketoacidosis and obtundation. Before initiating normal saline vs. 0.45% NaCl, determine the true glucose-corrected sodium using the Katz factor (1.6 mEq/L per 100 mg/dL glucose above 100).`,
    labs: [
      {name: 'Measured Na+', value: `${measuredNa}`, unit: 'mEq/L', flag: 'L'},
      {name: 'Serum K+', value: `${k}`, unit: 'mEq/L', flag: k > 5.2 ? 'H' : 'N'},
      {name: 'HCO3-', value: `${hco3}`, unit: 'mEq/L', flag: 'L'},
      {name: 'Serum Glucose', value: `${glucose}`, unit: 'mg/dL', flag: 'C'},
    ],
    question: 'What is the corrected serum sodium (mEq/L) using the 1.6 Katz factor?',
    unit: 'mEq/L',
    roundingInstruction: 'Round to 1 decimal place',
    answer: correctedNa,
    tolerance: 0.2,
    formulaHint: 'Corrected Na = Measured Na + 1.6 × [(Glucose − 100) ÷ 100]',
    solutionSteps: [
      `Glucose excess above 100 mg/dL: ${glucose} − 100 = ${glucose - 100} mg/dL.`,
      `Correction increment: 1.6 × (${glucose - 100} ÷ 100) = ${roundTo(0.016 * (glucose - 100), 2)} mEq/L.`,
      `Corrected Na: ${measuredNa} + ${roundTo(0.016 * (glucose - 100), 2)} = ${correctedNa} mEq/L.`,
    ],
  };
}

// 4. Albumin-Corrected Anion Gap + Delta-Delta (Corrected HCO3)
function genAlbuminDeltaGap(difficulty: DifficultyLevel): MedicalMathProblem {
  const na = randInt(134, 143);
  const cl = randInt(94, 102);
  const hco3 = randInt(10, 16);
  const albumin = roundTo(randInt(16, 28) / 10, 1);

  const rawAG = na - (cl + hco3);
  const correctedAG = roundTo(rawAG + 2.5 * (4.0 - albumin), 1);
  const askCorrectedBicarb = difficulty === 'fellow';

  if (askCorrectedBicarb) {
    // Delta-Delta: Corrected HCO3 = Measured HCO3 + (Corrected AG - 12)
    const correctedHco3 = roundTo(hco3 + (correctedAG - 12), 1);
    return {
      id: nextId('delta_delta'),
      title: 'Albumin-Corrected Delta-Delta HCO3',
      specialty: 'acid_base',
      difficulty,
      vignette: `An ICU cirrhotic patient with hypoalbuminemia has metabolic acidosis. First correct the anion gap for albumin (2.5 mEq/L per 1.0 g/dL below 4.0), then calculate the expected baseline bicarbonate (corrected HCO3) using a normal AG of 12.`,
      labs: [
        {name: 'Na+', value: `${na}`, unit: 'mEq/L'},
        {name: 'Cl-', value: `${cl}`, unit: 'mEq/L'},
        {name: 'HCO3-', value: `${hco3}`, unit: 'mEq/L', flag: 'L'},
        {name: 'Albumin', value: `${albumin}`, unit: 'g/dL', flag: 'L'},
      ],
      question: 'What is the albumin-adjusted corrected serum HCO3 (mEq/L)?',
      unit: 'mEq/L',
      roundingInstruction: 'Round to 1 decimal place',
      answer: correctedHco3,
      tolerance: 0.3,
      formulaHint:
        'Corrected AG = [Na − (Cl + HCO3)] + 2.5 × (4.0 − Albumin); Corrected HCO3 = Measured HCO3 + (Corrected AG − 12)',
      solutionSteps: [
        `Uncorrected Anion Gap: ${na} − (${cl} + ${hco3}) = ${rawAG} mEq/L.`,
        `Albumin correction: ${rawAG} + 2.5 × (4.0 − ${albumin}) = ${correctedAG} mEq/L.`,
        `Delta AG: ${correctedAG} − 12 = ${roundTo(correctedAG - 12, 1)} mEq/L.`,
        `Corrected HCO3: ${hco3} + ${roundTo(correctedAG - 12, 1)} = ${correctedHco3} mEq/L.`,
      ],
    };
  }

  return {
    id: nextId('corr_ag'),
    title: 'Albumin-Corrected Anion Gap',
    specialty: 'acid_base',
    difficulty,
    vignette: `A malnourished sepsis patient has severe hypoalbuminemia, masking an elevated anion gap metabolic acidosis. Correct the anion gap using 2.5 mEq/L per 1.0 g/dL albumin below 4.0 g/dL.`,
    labs: [
      {name: 'Na+', value: `${na}`, unit: 'mEq/L'},
      {name: 'Cl-', value: `${cl}`, unit: 'mEq/L'},
      {name: 'HCO3-', value: `${hco3}`, unit: 'mEq/L', flag: 'L'},
      {name: 'Albumin', value: `${albumin}`, unit: 'g/dL', flag: 'L'},
    ],
    question: 'What is the albumin-corrected anion gap (mEq/L)?',
    unit: 'mEq/L',
    roundingInstruction: 'Round to 1 decimal place',
    answer: correctedAG,
    tolerance: 0.2,
    formulaHint: 'Corrected AG = [Na − (Cl + HCO3)] + 2.5 × (4.0 − Albumin)',
    solutionSteps: [
      `Uncorrected AG = ${na} − (${cl} + ${hco3}) = ${rawAG} mEq/L.`,
      `Albumin deficit below 4.0: 4.0 − ${albumin} = ${roundTo(4.0 - albumin, 1)} g/dL.`,
      `Add 2.5 × ${roundTo(4.0 - albumin, 1)} = ${roundTo(2.5 * (4.0 - albumin), 2)} → ${correctedAG} mEq/L.`,
    ],
  };
}

// 5. Winter's Formula Expected PaCO2
function genWintersFormula(difficulty: DifficultyLevel): MedicalMathProblem {
  const hco3 = difficulty === 'intern' ? pick([8, 10, 12, 14, 16, 18]) : randInt(7, 19);
  const expectedPaCO2 = roundTo(1.5 * hco3 + 8, 1);

  return {
    id: nextId('winters'),
    title: "Winter's Formula Respiratory Compensation",
    specialty: 'acid_base',
    difficulty,
    vignette: `A resident evaluates an ABG/BMP for a patient with acute high-anion-gap metabolic acidosis before deciding whether to adjust ventilator minute ventilation.`,
    labs: [
      {name: 'Arterial pH', value: '7.21', flag: 'L'},
      {name: 'Serum HCO3-', value: `${hco3}`, unit: 'mEq/L', flag: 'L'},
      {name: 'Lactate', value: '6.4', unit: 'mmol/L', flag: 'H'},
    ],
    question:
      "Using Winter's formula, what is the midpoint expected PaCO2 (mmHg) for appropriate compensation?",
    unit: 'mmHg',
    roundingInstruction: 'Round to 1 decimal place (enter exact midpoint)',
    answer: expectedPaCO2,
    tolerance: 0.5,
    formulaHint: 'Expected PaCO2 = (1.5 × HCO3) + 8 (± 2 mmHg)',
    solutionSteps: [
      `Multiply HCO3 by 1.5: 1.5 × ${hco3} = ${roundTo(1.5 * hco3, 1)}.`,
      `Add 8: ${roundTo(1.5 * hco3, 1)} + 8 = ${expectedPaCO2} mmHg (acceptable range ${roundTo(expectedPaCO2 - 2, 1)}–${roundTo(expectedPaCO2 + 2, 1)} mmHg).`,
    ],
  };
}

// 6. Osmolar Gap with Ethanol Inclusion
function genOsmolarGap(difficulty: DifficultyLevel): MedicalMathProblem {
  const na = randInt(136, 144);
  const glucose = difficulty === 'intern' ? pick([90, 108, 126, 144, 180]) : randInt(95, 235);
  const bun = difficulty === 'intern' ? pick([14, 28, 42]) : randInt(14, 48);
  const ethanol = difficulty === 'intern' ? 0 : pick([46, 92, 115, 138, 184]);
  const calcOsm = 2 * na + glucose / 18 + bun / 2.8 + (ethanol > 0 ? ethanol / 4.6 : 0);
  const trueGap = randInt(18, 46);
  const measuredOsm = Math.round(calcOsm + trueGap);
  const exactGap = roundTo(measuredOsm - calcOsm, 1);

  return {
    id: nextId('osmgap'),
    title: 'Toxicology Osmolar Gap',
    specialty: 'toxicology',
    difficulty,
    vignette: `A confused patient is brought to the ED with suspected toxic alcohol ingestion. ${
      ethanol > 0
        ? 'Co-ingestion with ethanol is present; remember to account for serum ethanol in calculated osmolality (EtOH ÷ 4.6).'
        : 'Serum ethanol is undetectable.'
    }`,
    labs: [
      {name: 'Na+', value: `${na}`, unit: 'mEq/L'},
      {name: 'Glucose', value: `${glucose}`, unit: 'mg/dL'},
      {name: 'BUN', value: `${bun}`, unit: 'mg/dL'},
      {name: 'Ethanol', value: `${ethanol}`, unit: 'mg/dL', flag: ethanol > 0 ? 'H' : 'N'},
      {name: 'Measured Osm', value: `${measuredOsm}`, unit: 'mOsm/kg', flag: 'H'},
    ],
    question: 'Calculate the patient’s serum osmolar gap (mOsm/kg).',
    unit: 'mOsm/kg',
    roundingInstruction: 'Round to 1 decimal place',
    answer: exactGap,
    tolerance: 0.5,
    formulaHint:
      'Calc Osm = 2(Na) + Glucose/18 + BUN/2.8 + EtOH/4.6; Osmolar Gap = Measured − Calc Osm',
    solutionSteps: [
      `2 × Na = ${2 * na}`,
      `Glucose ÷ 18 = ${roundTo(glucose / 18, 2)}`,
      `BUN ÷ 2.8 = ${roundTo(bun / 2.8, 2)}`,
      ...(ethanol > 0 ? [`Ethanol ÷ 4.6 = ${roundTo(ethanol / 4.6, 2)}`] : []),
      `Calculated Osmolality = ${roundTo(calcOsm, 2)} mOsm/kg`,
      `Osmolar Gap = ${measuredOsm} − ${roundTo(calcOsm, 2)} = ${exactGap} mOsm/kg`,
    ],
  };
}

// 7. Cockcroft-Gault Creatinine Clearance
function genCockcroftGault(difficulty: DifficultyLevel): MedicalMathProblem {
  const isFemale = Math.random() < 0.5;
  const age = randInt(44, 82);
  const weight = randInt(56, 88);
  const scr = roundTo(randInt(11, 29) / 10, 1);
  const rawCrCl = ((140 - age) * weight) / (72 * scr);
  const crCl = roundTo(isFemale ? rawCrCl * 0.85 : rawCrCl, 1);

  return {
    id: nextId('crcl'),
    title: 'Cockcroft-Gault Renal Dosing (CrCl)',
    specialty: 'renal_fluids',
    difficulty,
    vignette: `Before ordering cefepime and enoxaparin for a ${age}-year-old ${
      isFemale ? 'female' : 'male'
    } weighing ${weight} kg (lean body habitus; use actual weight), determine creatinine clearance via Cockcroft-Gault.`,
    labs: [
      {name: 'Age / Sex', value: `${age} yo ${isFemale ? 'Female' : 'Male'}`},
      {name: 'Dosing Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Serum Creatinine', value: `${scr}`, unit: 'mg/dL', flag: scr > 1.3 ? 'H' : 'N'},
    ],
    question: 'What is the Cockcroft-Gault creatinine clearance (mL/min)?',
    unit: 'mL/min',
    roundingInstruction: 'Round to 1 decimal place',
    answer: crCl,
    tolerance: 0.4,
    formulaHint:
      'CrCl = [(140 − Age) × Weight] ÷ (72 × SCr) [× 0.85 if female]',
    solutionSteps: [
      `Numerator: (140 − ${age}) × ${weight} = ${(140 - age) * weight}.`,
      `Denominator: 72 × ${scr} = ${roundTo(72 * scr, 2)}.`,
      `Base value: ${roundTo(rawCrCl, 2)} mL/min.`,
      ...(isFemale
        ? [`Multiply by 0.85 for female sex: ${roundTo(rawCrCl, 2)} × 0.85 = ${crCl} mL/min.`]
        : [`Male sex factor = 1.0 → ${crCl} mL/min.`]),
    ],
  };
}

// 8. FENa (Fractional Excretion of Sodium)
function genFENa(difficulty: DifficultyLevel): MedicalMathProblem {
  const pNa = randInt(133, 144);
  const pCr = roundTo(randInt(16, 38) / 10, 1);
  const uNa = difficulty === 'intern' ? randInt(10, 55) : randInt(12, 74);
  const uCr = randInt(35, 140);
  const fena = roundTo(((uNa * pCr) / (pNa * uCr)) * 100, 2);

  return {
    id: nextId('fena'),
    title: 'Fractional Excretion of Sodium (FENa)',
    specialty: 'renal_fluids',
    difficulty,
    vignette: `A hospitalized patient develops oliguric AKI. Urine electrolytes are obtained prior to diuretic administration to differentiate prerenal azotemia from intrinsic ATN.`,
    labs: [
      {name: 'Urine Na+', value: `${uNa}`, unit: 'mEq/L'},
      {name: 'Serum Na+', value: `${pNa}`, unit: 'mEq/L'},
      {name: 'Urine Cr', value: `${uCr}`, unit: 'mg/dL'},
      {name: 'Serum Cr', value: `${pCr}`, unit: 'mg/dL', flag: 'H'},
    ],
    question: 'Calculate the Fractional Excretion of Sodium (FENa) in percent (%).',
    unit: '%',
    roundingInstruction: 'Round to 2 decimal places',
    answer: fena,
    tolerance: 0.06,
    formulaHint: 'FENa (%) = [(UNa × PCr) ÷ (PNa × UCr)] × 100',
    solutionSteps: [
      `Numerator: ${uNa} × ${pCr} = ${roundTo(uNa * pCr, 2)}.`,
      `Denominator: ${pNa} × ${uCr} = ${pNa * uCr}.`,
      `Ratio × 100: (${roundTo(uNa * pCr, 2)} ÷ ${pNa * uCr}) × 100 = ${fena}%.`,
    ],
  };
}

// 9. Parkland Burn Resuscitation (Remaining First 8 Hours Trap)
function genParklandBurn(difficulty: DifficultyLevel): MedicalMathProblem {
  const weight = randInt(60, 102);
  const tbsa = randInt(25, 65);
  const hoursDelayed = difficulty === 'intern' ? 0 : pick([1, 2, 3]);
  const total24h = 4 * weight * tbsa;
  const firstHalf = total24h / 2;
  const remainingHours = 8 - hoursDelayed;
  const rate = roundTo(firstHalf / remainingHours, 1);

  return {
    id: nextId('parkland'),
    title: 'Parkland Burn Resuscitation Rate',
    specialty: 'critical_care',
    difficulty,
    vignette: `A ${weight} kg patient sustained ${tbsa}% TBSA deep partial- and full-thickness thermal burns. ${
      hoursDelayed > 0
        ? `Transport was delayed; the patient arrives ${hoursDelayed} hour${hoursDelayed > 1 ? 's' : ''} after the burn injury with no prior IV fluids given.`
        : 'The patient arrives immediately (0 hours post-burn).'
    }`,
    labs: [
      {name: 'Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Burn Area', value: `${tbsa}`, unit: '% TBSA'},
      {name: 'Time Since Burn', value: `${hoursDelayed}`, unit: 'hr'},
    ],
    question: `Using the Parkland formula (4 mL/kg/%TBSA), what Lactated Ringer's rate (mL/hr) is needed over the remaining ${remainingHours} hours of the first 8-hour window?`,
    unit: 'mL/hr',
    roundingInstruction: 'Round to 1 decimal place',
    answer: rate,
    tolerance: 1.5,
    formulaHint:
      'Total 24h = 4 × kg × %TBSA. Give 50% in first 8h from time of burn ÷ (8 − hours elapsed).',
    solutionSteps: [
      `Total 24h Parkland volume: 4 × ${weight} kg × ${tbsa}% = ${total24h} mL.`,
      `First 8-hour volume (50%): ${total24h} ÷ 2 = ${firstHalf} mL.`,
      `Remaining window from time of burn: 8 − ${hoursDelayed} = ${remainingHours} hr.`,
      `Infusion rate: ${firstHalf} mL ÷ ${remainingHours} hr = ${rate} mL/hr.`,
    ],
  };
}

// 10. Hypernatremia Free Water Deficit
function genFreeWaterDeficit(difficulty: DifficultyLevel): MedicalMathProblem {
  const isFemale = Math.random() < 0.5;
  const isElderly = difficulty === 'fellow';
  const tbwFactor = isElderly ? (isFemale ? 0.45 : 0.5) : isFemale ? 0.5 : 0.6;
  const weight = randInt(58, 92);
  const na = randInt(154, 168);
  const targetNa = 140;
  const tbw = roundTo(tbwFactor * weight, 2);
  const deficit = roundTo(tbw * (na / targetNa - 1), 2);

  return {
    id: nextId('fwd'),
    title: 'Hypernatremia Free Water Deficit',
    specialty: 'renal_fluids',
    difficulty,
    vignette: `An ${isElderly ? '81-year-old' : 'adult'} ${
      isFemale ? 'female' : 'male'
    } weighing ${weight} kg is admitted with hypernatremia (use TBW factor ${tbwFactor}). Calculate the total free water deficit to reach a target Na+ of ${targetNa} mEq/L.`,
    labs: [
      {name: 'Weight', value: `${weight}`, unit: 'kg'},
      {name: 'TBW Factor', value: `${tbwFactor}`},
      {name: 'Current Na+', value: `${na}`, unit: 'mEq/L', flag: 'H'},
      {name: 'Target Na+', value: `${targetNa}`, unit: 'mEq/L'},
    ],
    question: 'What is the total free water deficit in Liters (L)?',
    unit: 'L',
    roundingInstruction: 'Round to 2 decimal places',
    answer: deficit,
    tolerance: 0.08,
    formulaHint: 'Free Water Deficit (L) = (TBW Factor × Weight) × [(Current Na ÷ Target Na) − 1]',
    solutionSteps: [
      `Total Body Water (TBW): ${tbwFactor} × ${weight} kg = ${tbw} L.`,
      `Sodium ratio minus 1: (${na} ÷ ${targetNa}) − 1 = ${roundTo(na / targetNa - 1, 4)}.`,
      `Deficit: ${tbw} × ${roundTo(na / targetNa - 1, 4)} = ${deficit} L.`,
    ],
  };
}

// 11. Neuro ICU: MAP & Cerebral Perfusion Pressure (CPP) or 20% Mannitol Volume
function genNeuroCPP(difficulty: DifficultyLevel): MedicalMathProblem {
  if (difficulty === 'intern') {
    const sbp = randInt(98, 138);
    const dbp = randInt(54, 78);
    const icp = randInt(18, 30);
    const map = (sbp + 2 * dbp) / 3;
    const cpp = roundTo(map - icp, 1);

    return {
      id: nextId('cpp'),
      title: 'Cerebral Perfusion Pressure (CPP)',
      specialty: 'pediatrics_neuro',
      difficulty,
      vignette: `A traumatic brain injury patient in the Neuro ICU has an external ventricular drain (EVD) measuring intracranial pressure. Determine current cerebral perfusion pressure.`,
      labs: [
        {name: 'Blood Pressure', value: `${sbp}/${dbp}`, unit: 'mmHg'},
        {name: 'ICP', value: `${icp}`, unit: 'mmHg', flag: 'H'},
      ],
      question: 'Calculate the Cerebral Perfusion Pressure (CPP) in mmHg.',
      unit: 'mmHg',
      roundingInstruction: 'Round to 1 decimal place',
      answer: cpp,
      tolerance: 0.4,
      formulaHint: 'MAP = (SBP + 2 × DBP) ÷ 3; CPP = MAP − ICP',
      solutionSteps: [
        `MAP = (${sbp} + 2 × ${dbp}) ÷ 3 = ${roundTo(map, 2)} mmHg.`,
        `CPP = ${roundTo(map, 2)} − ${icp} = ${cpp} mmHg.`,
      ],
    };
  }

  const weight = randInt(16, 38);
  const multiplier = pick([1.5, 2]);
  const baseRate =
    weight > 20 ? 40 + 20 + (weight - 20) : 40 + 2 * (weight - 10);
  const rate = roundTo(baseRate * multiplier, 1);

  return {
    id: nextId('peds_421'),
    title: 'Pediatric Holliday-Segar Maintenance Fluid',
    specialty: 'pediatrics_neuro',
    difficulty,
    vignette: `A ${weight} kg pediatric patient with moderate dehydration and ketosis requires IV D5 0.9% NaCl at ${multiplier}× standard maintenance using the 4-2-1 rule.`,
    labs: [
      {name: 'Child Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Fluid Order', value: `${multiplier}×`, unit: 'Maintenance'},
    ],
    question: 'What hourly infusion rate (mL/hr) should be ordered?',
    unit: 'mL/hr',
    roundingInstruction: 'Round to 1 decimal place',
    answer: rate,
    tolerance: 0.2,
    formulaHint:
      '1× Maintenance = 40 mL/hr (first 10 kg) + 20 mL/hr (next 10 kg) + 1 mL/kg/hr (each kg > 20). Multiply by factor.',
    solutionSteps: [
      weight > 20
        ? `4-2-1 base rate: (4×10) + (2×10) + 1×(${weight}−20) = 40 + 20 + ${weight - 20} = ${baseRate} mL/hr.`
        : `4-2-1 base rate: (4×10) + 2×(${weight}−10) = ${baseRate} mL/hr.`,
      `Apply ${multiplier}× factor: ${baseRate} × ${multiplier} = ${rate} mL/hr.`,
    ],
  };
}

// 12. Alveolar-arterial (A-a) Oxygen Gradient
function genAaGradient(difficulty: DifficultyLevel): MedicalMathProblem {
  const fio2 = difficulty === 'intern' ? pick([0.21, 0.4, 0.5]) : roundTo(randInt(30, 80) / 100, 2);
  const paco2 = randInt(28, 52);
  const pao2 = randInt(62, 118);
  const pAO2 = fio2 * (760 - 47) - paco2 / 0.8;
  const aaGrad = roundTo(pAO2 - pao2, 1);

  return {
    id: nextId('aa_grad'),
    title: 'Alveolar-Arterial (A-a) O2 Gradient',
    specialty: 'cardiology',
    difficulty,
    vignette: `A tachypneic postoperative patient at sea level (Patm = 760 mmHg, PH2O = 47 mmHg, RQ = 0.8) has an ABG drawn on FiO2 ${fio2}. Evaluate shunt/V-Q mismatch by calculating the A-a gradient.`,
    labs: [
      {name: 'FiO2', value: `${Math.round(fio2 * 100)}%`, unit: `(${fio2})`},
      {name: 'PaO2', value: `${pao2}`, unit: 'mmHg'},
      {name: 'PaCO2', value: `${paco2}`, unit: 'mmHg'},
    ],
    question: 'What is the Alveolar-arterial (A-a) oxygen gradient (mmHg)?',
    unit: 'mmHg',
    roundingInstruction: 'Round to 1 decimal place',
    answer: aaGrad,
    tolerance: 0.6,
    formulaHint: 'PAO2 = FiO2 × (760 − 47) − (PaCO2 ÷ 0.8); A-a Gradient = PAO2 − PaO2',
    solutionSteps: [
      `Inspired PO2: ${fio2} × 713 = ${roundTo(fio2 * 713, 2)} mmHg.`,
      `Alveolar CO2 term: ${paco2} ÷ 0.8 = ${roundTo(paco2 / 0.8, 2)} mmHg.`,
      `PAO2 = ${roundTo(fio2 * 713, 2)} − ${roundTo(paco2 / 0.8, 2)} = ${roundTo(pAO2, 2)} mmHg.`,
      `A-a Gradient = ${roundTo(pAO2, 2)} − ${pao2} = ${aaGrad} mmHg.`,
    ],
  };
}

// 13. Heparin Weight-Based Infusion Rate (units/kg/hr -> mL/hr)
function genHeparinInfusion(difficulty: DifficultyLevel): MedicalMathProblem {
  const weight = randInt(64, 118);
  const unitsPerKgHr = difficulty === 'intern' ? pick([12, 15, 18]) : randInt(12, 20);
  const concUnitsPerMl = 100; // 25,000 units in 250 mL
  const totalUnitsHr = weight * unitsPerKgHr;
  const mlHr = roundTo(totalUnitsHr / concUnitsPerMl, 1);

  return {
    id: nextId('heparin'),
    title: 'Heparin Protocol Infusion Rate',
    specialty: 'cardiology',
    difficulty,
    vignette: `A ${weight} kg patient with acute submassive PE is started on an unfractionated heparin protocol at ${unitsPerKgHr} units/kg/hr. Standard bag concentration is 25,000 units in 250 mL 0.45% NaCl.`,
    labs: [
      {name: 'Patient Weight', value: `${weight}`, unit: 'kg'},
      {name: 'Ordered Rate', value: `${unitsPerKgHr}`, unit: 'units/kg/hr'},
      {name: 'Standard Bag', value: '25,000 U / 250 mL'},
    ],
    question: 'At what pump rate (mL/hr) should the heparin drip be initiated?',
    unit: 'mL/hr',
    roundingInstruction: 'Round to 1 decimal place',
    answer: mlHr,
    tolerance: 0.2,
    formulaHint: 'Rate (mL/hr) = (Weight × units/kg/hr) ÷ (25,000 ÷ 250)',
    solutionSteps: [
      `Bag concentration: 25,000 units ÷ 250 mL = 100 units/mL.`,
      `Hourly units: ${weight} kg × ${unitsPerKgHr} units/kg/hr = ${totalUnitsHr} units/hr.`,
      `Pump rate: ${totalUnitsHr} ÷ 100 = ${mlHr} mL/hr.`,
    ],
  };
}

const GENERATORS: Array<{
  specialty: Exclude<MedicalSpecialty, 'all'>;
  fn: (d: DifficultyLevel) => MedicalMathProblem;
}> = [
  {specialty: 'critical_care', fn: genPressorRate},
  {specialty: 'critical_care', fn: genReverseDobutamine},
  {specialty: 'critical_care', fn: genParklandBurn},
  {specialty: 'acid_base', fn: genCorrectedSodium},
  {specialty: 'acid_base', fn: genAlbuminDeltaGap},
  {specialty: 'acid_base', fn: genWintersFormula},
  {specialty: 'toxicology', fn: genOsmolarGap},
  {specialty: 'renal_fluids', fn: genCockcroftGault},
  {specialty: 'renal_fluids', fn: genFENa},
  {specialty: 'renal_fluids', fn: genFreeWaterDeficit},
  {specialty: 'pediatrics_neuro', fn: genNeuroCPP},
  {specialty: 'cardiology', fn: genAaGradient},
  {specialty: 'cardiology', fn: genHeparinInfusion},
];

export function generateMedicalMathProblem(
  difficulty: DifficultyLevel,
  specialty: MedicalSpecialty,
  excludeTitles: string[] = [],
): MedicalMathProblem {
  let pool =
    specialty === 'all'
      ? GENERATORS
      : GENERATORS.filter((g) => g.specialty === specialty);

  if (pool.length === 0) {
    pool = GENERATORS;
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const chosen = pick(pool);
    const problem = chosen.fn(difficulty);
    if (!excludeTitles.includes(problem.title) || pool.length === 1) {
      return problem;
    }
  }
  return pick(pool).fn(difficulty);
}

export function isAnswerCorrect(userInput: string, problem: MedicalMathProblem): boolean {
  const cleaned = userInput.trim().replace(/,/g, '');
  if (!cleaned) return false;
  const parsed = Number(cleaned);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) return false;
  return Math.abs(parsed - problem.answer) <= problem.tolerance;
}

export const CLINICAL_FORMULAS: FormulaReferenceItem[] = [
  {
    id: 'f_pressor',
    name: 'Weight-Based Infusion Rate',
    specialty: 'critical_care',
    equation: 'Rate (mL/hr) = [Dose (mcg/kg/min) × Weight (kg) × 60] ÷ Conc (mcg/mL)',
    variables: 'Standard Norepinephrine: 4 mg/250 mL = 16 mcg/mL; 8 mg/250 mL = 32 mcg/mL.',
    clinicalPearl: 'Double-check concentration label on the pump; double/quadruple strength bags are common in ICU shock.',
  },
  {
    id: 'f_katz',
    name: 'Corrected Sodium in Hyperglycemia (Katz)',
    specialty: 'acid_base',
    equation: 'Corrected Na+ = Measured Na+ + 1.6 × [(Glucose − 100) ÷ 100]',
    variables: 'Glucose in mg/dL, Na+ in mEq/L. (Some clinicians use 2.4 above 400 mg/dL.)',
    clinicalPearl: 'Prevents premature switching to hypotonic fluids before evaluating true extracellular tonicity.',
  },
  {
    id: 'f_winters',
    name: "Winter's Formula (Metabolic Acidosis)",
    specialty: 'acid_base',
    equation: 'Expected PaCO2 = (1.5 × HCO3−) + 8 ± 2 mmHg',
    variables: 'Measured PaCO2 > upper limit indicates concomitant respiratory acidosis.',
    clinicalPearl: 'Rapid bedside screen for impending ventilatory fatigue in DKA or severe sepsis.',
  },
  {
    id: 'f_ag_alb',
    name: 'Albumin-Corrected Anion Gap & Delta-Delta',
    specialty: 'acid_base',
    equation: 'Corrected AG = [Na − (Cl + HCO3)] + 2.5 × (4.0 − Albumin)',
    variables: 'Corrected HCO3 = Measured HCO3 + (Corrected AG − 12).',
    clinicalPearl: 'Every 1 g/dL drop in albumin lowers the baseline anion gap by ~2.5 mEq/L.',
  },
  {
    id: 'f_osmgap',
    name: 'Serum Osmolar Gap',
    specialty: 'toxicology',
    equation: 'Calc Osm = 2(Na) + (Glucose ÷ 18) + (BUN ÷ 2.8) + (Ethanol ÷ 4.6)',
    variables: 'Osmolar Gap = Measured Osm − Calc Osm (normal < 10 mOsm/kg).',
    clinicalPearl: 'Always include measured ethanol before attributing a high gap to methanol or ethylene glycol.',
  },
  {
    id: 'f_cg',
    name: 'Cockcroft-Gault Creatinine Clearance',
    specialty: 'renal_fluids',
    equation: 'CrCl = [(140 − Age) × Weight (kg)] ÷ (72 × SCr)  [× 0.85 if female]',
    variables: 'SCr in mg/dL. Use IBW or adjusted BW in obesity when steady-state.',
    clinicalPearl: 'Remains the FDA reference standard for most antimicrobial and DOAC renal dose adjustments.',
  },
  {
    id: 'f_fena',
    name: 'Fractional Excretion of Sodium (FENa)',
    specialty: 'renal_fluids',
    equation: 'FENa (%) = [(Urine Na × Serum Cr) ÷ (Serum Na × Urine Cr)] × 100',
    variables: '< 1% suggests prerenal physiology; > 2% suggests intrinsic tubular injury (ATN).',
    clinicalPearl: 'Unreliable after loop diuretics; switch to FEUrea (< 35% prerenal) when diuretics are onboard.',
  },
  {
    id: 'f_parkland',
    name: 'Parkland Burn Resuscitation',
    specialty: 'critical_care',
    equation: '24h LR Volume = 4 mL × Weight (kg) × %TBSA',
    variables: 'Give 50% in the first 8h measured from the exact time of burn injury.',
    clinicalPearl: 'Titrate actual hourly fluids to urine output 0.5 mL/kg/hr (1.0 mL/kg/hr in electrical burns).',
  },
  {
    id: 'f_fwd',
    name: 'Free Water Deficit in Hypernatremia',
    specialty: 'renal_fluids',
    equation: 'FWD (L) = (TBW Factor × Weight) × [(Current Na ÷ Target Na) − 1]',
    variables: 'TBW Factor: 0.6 young male, 0.5 young female/elderly male, 0.45 elderly female.',
    clinicalPearl: 'Limit chronic hypernatremia correction to ≤ 8–10 mEq/L per 24h to avoid cerebral edema.',
  },
  {
    id: 'f_aa',
    name: 'Alveolar-Arterial (A-a) O2 Gradient',
    specialty: 'cardiology',
    equation: 'A-a = [FiO2 × (760 − 47) − (PaCO2 ÷ 0.8)] − PaO2',
    variables: 'Expected normal on room air ≈ (Age ÷ 4) + 4 mmHg.',
    clinicalPearl: 'Normal A-a gradient with hypercapnia points toward hypoventilation rather than parenchymal lung disease.',
  },
  {
    id: 'f_cpp',
    name: 'Mean Arterial & Cerebral Perfusion Pressure',
    specialty: 'pediatrics_neuro',
    equation: 'MAP = (SBP + 2 × DBP) ÷ 3;   CPP = MAP − ICP',
    variables: 'Target CPP typically 60–70 mmHg in adult traumatic brain injury.',
    clinicalPearl: 'Zero both arterial transducer and EVD at the tragus (foramen of Monro) when calculating true CPP.',
  },
  {
    id: 'f_421',
    name: 'Holliday-Segar 4-2-1 Maintenance Fluids',
    specialty: 'pediatrics_neuro',
    equation: '4 mL/kg/hr (0–10 kg) + 2 mL/kg/hr (10–20 kg) + 1 mL/kg/hr (>20 kg)',
    variables: 'Quick shortcut for weight > 20 kg: Weight (kg) + 40 = mL/hr.',
    clinicalPearl: 'Use isotonic maintenance fluids (D5 0.9% NaCl) in hospitalized children to prevent iatrogenic hyponatremia.',
  },
];
