/**
 * The App Store v1.0.0 calculator data, moved verbatim out of app/appstore/calculators.tsx (G-32) so the v1 screen and
 * the 2.0 tools (drip builder G-36, opioid conversion G-34) read the same values. Values are unchanged (D-12);
 * verification is Phase V and any change is logged in Corrections.
 */
// macBar corrected 16 Dec 2026 (V-D52d, D-86, Corrections): MAC-BAR is 1.5 x MAC, not the 1.1 x MAC v1 shipped
// (Barash 9e ch 18 "approximated at 50% higher than standard MAC"; Miller's Basics 8e ch 7 "approximately 1.5 to 1.6
// times MAC"; Roizen 1981 1.45-1.6 MAC). These are without an opioid; an opioid lowers MAC-BAR steeply (Katoh 1999).
export const VOLATILE_AGENTS = [
  { name: 'Sevoflurane', mac: 2.0, macAwake: 0.6, macBar: 3.0, bloodGas: 0.65 },
  { name: 'Desflurane', mac: 6.0, macAwake: 2.4, macBar: 9.0, bloodGas: 0.42 },
  { name: 'Isoflurane', mac: 1.15, macAwake: 0.4, macBar: 1.73, bloodGas: 1.4 },
];

export type VasoactiveV1 = {
  name: string;
  unit: string;
  range: string;
  stdConc: number;
  stdVolume: number;
  defaultDose: number;
  minDose: number;
  maxDose: number;
  step: number;
  fixedDose?: boolean;
};

export const VASOACTIVE_DRUGS: VasoactiveV1[] = [
  {
    name: 'Norepinephrine',
    unit: 'mcg/kg/min',
    range: '0.01–0.5',
    stdConc: 4,
    stdVolume: 250,
    defaultDose: 0.1,
    minDose: 0.01,
    maxDose: 0.5,
    step: 0.01,
  },
  {
    name: 'Epinephrine',
    unit: 'mcg/kg/min',
    range: '0.01–0.3',
    stdConc: 4,
    stdVolume: 250,
    defaultDose: 0.05,
    minDose: 0.01,
    maxDose: 0.3,
    step: 0.01,
  },
  {
    name: 'Phenylephrine',
    unit: 'mcg/kg/min',
    range: '0.1–0.5',
    stdConc: 40,
    stdVolume: 250,
    defaultDose: 0.2,
    minDose: 0.05,
    maxDose: 1.0,
    step: 0.05,
  },
  {
    name: 'Vasopressin',
    unit: 'units/min',
    range: '0.01–0.04',
    stdConc: 20,
    stdVolume: 250,
    defaultDose: 0.02,
    minDose: 0.01,
    maxDose: 0.04,
    step: 0.005,
    fixedDose: true,
  },
  {
    name: 'Dobutamine',
    unit: 'mcg/kg/min',
    range: '2–20',
    stdConc: 250,
    stdVolume: 250,
    defaultDose: 5,
    minDose: 1,
    maxDose: 20,
    step: 0.5,
  },
  {
    name: 'Milrinone',
    unit: 'mcg/kg/min',
    range: '0.375–0.75',
    stdConc: 20,
    stdVolume: 100,
    defaultDose: 0.375,
    minDose: 0.1,
    maxDose: 0.75,
    step: 0.025,
  },
  {
    name: 'Nitroglycerin',
    unit: 'mcg/kg/min',
    // range corrected 16 Dec 2026 (V-D52d, Corrections): M&M 7e ch 15 gives 0.5–5 mcg/kg/min; the slider already
    // reaches 5, so only the printed typical range changes. The product label titrates from 5 mcg/min with no
    // weight-based ceiling (label-nitroglycerin).
    range: '0.5–5',
    stdConc: 50,
    stdVolume: 250,
    defaultDose: 0.5,
    minDose: 0.1,
    maxDose: 5,
    step: 0.1,
  },
  {
    name: 'Nicardipine',
    unit: 'mg/hr',
    range: '5–15',
    stdConc: 20,
    stdVolume: 200,
    defaultDose: 5,
    minDose: 1,
    maxDose: 15,
    step: 0.5,
    fixedDose: true,
  },
];

export const ANTIBIOTIC_PROCEDURES: { label: string; firstLine: string; dose: string; altPCN: string; redosing: string; timing: string }[] = [
  { label: 'General / Incision (default)', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Clindamycin 900 mg IV or Vancomycin 15 mg/kg IV', redosing: 'q4h (cefazolin); Vanco infusion start 60–120 min pre-incision', timing: 'Within 60 min before incision' },
  { label: 'Cardiac / Open Heart', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Vancomycin 15 mg/kg IV + Gentamicin 5 mg/kg', redosing: 'q4h (cefazolin); Vanco pre-CPB only', timing: 'Within 60 min before incision; before CPB' },
  { label: 'Colorectal / Bowel', firstLine: 'Cefoxitin', dose: '2 g IV', altPCN: 'Clindamycin 900 mg IV + Gentamicin 5 mg/kg', redosing: 'q2h (cefoxitin); single dose adequate for most cases', timing: 'Within 60 min before incision' },
  { label: 'Hip / Knee Arthroplasty', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Vancomycin 15 mg/kg IV', redosing: 'q4h (cefazolin); Vanco pre-tourniquet if used', timing: 'Within 60 min before incision' },
  { label: 'Neurosurgery / Craniotomy', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Vancomycin 15 mg/kg IV', redosing: 'q4h (cefazolin)', timing: 'Within 60 min before incision' },
  { label: 'Vascular (Arterial)', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Vancomycin 15 mg/kg IV', redosing: 'q4h (cefazolin); Vanco single dose', timing: 'Within 60 min before incision' },
  { label: 'Cesarean Section', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Clindamycin 900 mg IV + Gentamicin 5 mg/kg', redosing: 'Single dose (most cases); q4h if prolonged', timing: 'Before skin incision (NOT at cord clamp per ACOG 2018)' },
  { label: 'Appendectomy', firstLine: 'Cefoxitin', dose: '2 g IV', altPCN: 'Clindamycin 900 mg IV + Gentamicin 5 mg/kg', redosing: 'q2h or single dose if uncomplicated', timing: 'Within 60 min before incision' },
  { label: 'Urologic (No Bowel Prep)', firstLine: 'Cefazolin', dose: '2 g IV (<120 kg); 3 g IV (≥120 kg)', altPCN: 'Trimethoprim-sulfamethoxazole or Fluoroquinolone', redosing: 'q4h (cefazolin)', timing: 'Within 60 min before incision' },
  { label: 'Head & Neck (Clean-Contaminated)', firstLine: 'Ampicillin-sulbactam', dose: '3 g IV', altPCN: 'Clindamycin 900 mg IV + Gentamicin 5 mg/kg', redosing: 'q2h (amp-sulbactam)', timing: 'Within 60 min before incision' },
];

export const OPIOID_EQUIANALGESIC = [
  { name: 'Morphine IV', factor: 1.0, unit: 'mg' },
  { name: 'Morphine PO', factor: 3.0, unit: 'mg' },
  { name: 'Hydromorphone IV', factor: 0.2, unit: 'mg' },
  { name: 'Hydromorphone PO', factor: 0.75, unit: 'mg' },
  { name: 'Oxycodone PO', factor: 1.5, unit: 'mg' },
  { name: 'Fentanyl IV', factor: 0.01, unit: 'mg' },
  { name: 'Fentanyl Patch', factor: 0.1, unit: 'mcg/h patch (×24 for daily dose)' },
  { name: 'Hydrocodone PO', factor: 1.5, unit: 'mg' },
  { name: 'Codeine PO', factor: 6.67, unit: 'mg' },
  { name: 'Tramadol PO', factor: 10.0, unit: 'mg' },
];
