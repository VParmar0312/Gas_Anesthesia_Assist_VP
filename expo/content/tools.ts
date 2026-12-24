import { blockCoverage, compareBlocks, coverageFor } from "./blockCoverage";
import { TEG_NORMALS, tegLiverTransplant } from "../utils/teg";
import {
  apartFrom,
  bodyMetrics,
  dilution,
  bloodLoss,
  lidocaineCeiling,
  maintenance421,
  numberInput,
  percentToMgMl,
  roundDown,
  stopBang,
  doseUnits,
  DoseUnit,
  rateFromDose,
  doseFromRate,
  doseToVolume,
  predictedBodyWeight,
} from "../utils/calculations";
import {
  alveolarO2,
  deadSpaceFraction,
  drivingPressure,
  o2Constants,
  staticCompliance,
  tidalVolumeForPbw,
  O2Constants,
  o2Content,
  o2Delivery,
  shuntFraction,
} from "../utils/respiratory";
import { cerebralPerfusion, coronaryPerfusion } from "../utils/perfusion";
import {
  bloodVolumeCoefficients,
  BloodVolumeLine,
  estimatedBloodVolume,
  expectedRiseAdultUnits,
  expectedRiseByVolume,
  fastingDeficit,
  maintenanceAnyWeight,
} from "../utils/blood";
import {
  blockPlan,
  localMaximum,
  LocalProduct,
  localProducts,
} from "../utils/localAnesthetic";
import {
  cockcroftGault,
  correctedCalcium,
  correctedSodium,
} from "../utils/electrolytes";
import { ageAdjustedMac, cylinderMinutes } from "../utils/anesthesiaMachine";
import {
  BurnFormula,
  burnFluids,
  burnFormulas,
  urineTarget,
} from "../utils/burns";
import {
  ARISCAT_POINTS,
  apfel,
  ariscat,
  dasi,
  DASI_ITEMS,
  PERISCOPE_POINTS,
  periscope,
  rcri,
} from "../utils/riskScores";
import { ratioLabel, transfusionTally } from "../utils/transfusion";
import { qtc, Sex } from "../utils/qtc";
import {
  ALDRETE_ITEMS,
  DISCHARGE_SCORE,
  PADS_ITEMS,
  scoreItems,
  type ScoreItem,
} from "../utils/pacuScores";
import { blockSelection } from "./blockSelection";
import { blocks } from "./regional";
import {
  Agent,
  AGENT_TABLE,
  footprint,
  maintenanceO2,
} from "../utils/freshGas";
import {
  FIRE_QUESTIONS,
  blendedOxygen,
  firePrevention,
  fireRisk,
} from "../utils/fireRisk";
import {
  AIRWAY_QUESTIONS,
  MALLAMPATI,
  airwayAssessment,
} from "../utils/airwayRisk";
import {
  convertOpioid,
  formatRange,
  opioidByName,
  OPIOIDS,
} from "../utils/opioids";
import { VASOACTIVE_DRUGS } from "./appstore/calculators.v1";
import {
  doseContents,
  EpinephrineRatio,
  epinephrineRatios,
  laborPumpHourly,
} from "../utils/neuraxial";
import {
  dripDoseFromRate,
  dripPerMinute,
  dripRate,
  dripUnits,
  mixConcentration,
} from "../utils/drip";
export interface ToolField {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  zero?: boolean;
  /** G-36: may be left empty; the tool's calculate decides when it is needed. */
  optional?: boolean;
  /** G-36: a unit that follows the inputs (for example the chosen drug's dose unit). */
  unitFrom?: (v: Record<string, string>) => string | undefined;
  /** S-406: true when the other inputs make this one unnecessary; it is then neither asked for nor checked. */
  notNeeded?: (v: Record<string, string>) => boolean;
}
/** `over` (S-400): past a maximum; the page adds the caution colour and icon. `short` (S-429): the tray's few words for it. */
export type ResultRow = { label: string; value: string; over?: boolean; short?: string };
export interface ToolDefinition {
  id: string;
  /**
   * G-01: "arithmetic" is unit conversion or a definition (no clinical constant); "clinical" uses a formula, constant or
   * threshold from the literature and must cite at least one source (tests/tool-framework.test.ts).
   */
  kind: "arithmetic" | "clinical";
  title: string;
  scope: string;
  formula: string;
  fields: ToolField[];
  /** `initial` (H-28c) is the value a choice starts with, for optional choices such as a second block. */
  choices?: {
    id: string;
    label: string;
    values: string[];
    initial?: string;
    notNeeded?: ToolField["notNeeded"];
  }[];
  confirm?: string;
  sources: string[];
  calculate: (v: Record<string, string>) => ResultRow[];
}
const field = (
  id: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  zero = false,
) => ({ id, label, unit, min, max, zero });
const weight = field("weight", "Confirmed measured weight", "kg", 1, 300);
const read = (v: Record<string, string>, f: ToolField) =>
  numberInput(v[f.id] ?? "", f.label, f.min, f.max, f.zero);
const n = (v: Record<string, string>, id: string) => Number(v[id]);
const fmt = (value: number, unit: string) =>
  `${value.toLocaleString("en-US", { maximumSignificantDigits: 6, useGrouping: false })} ${unit}`;
/** S-406: block-plan's second agent, at a volume of 0 mL, needs no name and no concentration. */
const noSecondAgent = (v: Record<string, string>) =>
  (v.mb ?? "").trim() !== "" && n(v, "mb") === 0;
const BLOCK_NAMES = blockCoverage.map((c) => c.name);
const dripPreset = (name: string | undefined) =>
  VASOACTIVE_DRUGS.find((d) => d.name === name);
export const toolDefinitions: ToolDefinition[] = [
  {
    id: "percent",
    kind: "arithmetic",
    title: "Percent concentration",
    scope:
      "Arithmetic for percentage weight/volume (grams per 100 mL). Not appropriate for volume/volume percentage or a product expressed by a different convention.",
    formula: "mg/mL = percent w/v × 10.",
    fields: [field("percent", "Concentration", "% w/v", 0.00001, 100)],
    sources: [],
    calculate: (v) => [
      {
        label: "Concentration",
        value: fmt(percentToMgMl(n(v, "percent")), "mg/mL"),
      },
    ],
  },
  {
    id: "units",
    kind: "arithmetic",
    title: "Measurement conversion",
    scope:
      "Arithmetic only. Confirm the source measurement and enter the correct unit; no clinical weight or dose is inferred.",
    formula: "1 lb = 0.45359237 kg exactly. 1 inch = 2.54 cm exactly.",
    fields: [
      field("value", "Measured value", "selected input unit", 0.00001, 100000),
    ],
    choices: [
      {
        id: "direction",
        label: "Conversion",
        values: ["lb → kg", "kg → lb", "in → cm", "cm → in"],
      },
    ],
    sources: [],
    calculate: (v) => {
      const factor: Record<string, number> = {
        "lb → kg": 0.45359237,
        "kg → lb": 1 / 0.45359237,
        "in → cm": 2.54,
        "cm → in": 1 / 2.54,
      };
      return [
        {
          label: "Converted measurement",
          value: fmt(
            n(v, "value") * factor[v.direction],
            v.direction.split(" → ")[1],
          ),
        },
      ];
    },
  },

  {
    id: "body",
    kind: "clinical",
    title: "Adult body size",
    scope:
      "Adults only. App input domain: height 152.4–220 cm, weight 30–250 kg, BMI 14–60. These bounds are product restrictions, not a validated range. Do not substitute one weight scalar for another in dosing.",
    formula:
      "BMI = kg / m². IBW (Devine) = 50 (male) or 45.5 (female) + 2.3 kg per inch (2.54 cm) over 152.4 cm. Corrected weight = IBW + 0.4 × (actual − IBW). PBW (ARDSNet) = 50 or 45.5 + 0.91 × (cm − 152.4). LBW uses the Janmahasatian model. Mosteller BSA = √(cm × kg / 3600).",
    fields: [
      { ...weight, min: 30, max: 250 },
      field("height", "Measured height", "cm", 152.4, 220),
    ],
    choices: [
      {
        id: "sex",
        label: "Sex coefficient used by the published formula",
        values: ["male", "female"],
      },
    ],
    sources: ["pbw", "lbw", "lbwMethod", "bsa", "millers-basics8-ch4"],
    calculate: (v) => {
      const r = bodyMetrics(
        n(v, "weight"),
        n(v, "height"),
        v.sex as "male" | "female",
      );
      return [
        { label: "Body mass index", value: fmt(r.bmi, "kg/m²") },
        { label: "Ideal body weight (Devine)", value: fmt(r.ibw, "kg") },
        { label: "Corrected body weight", value: fmt(r.adjusted, "kg") },
        { label: "Predicted body weight", value: fmt(r.pbw, "kg") },
        { label: "Estimated lean body weight", value: fmt(r.lbw, "kg") },
        { label: "Body surface area", value: fmt(r.bsa, "m²") },
      ];
    },
  },
  {
    id: "infusion",
    kind: "arithmetic",
    title: "Infusion conversion",
    scope:
      "Arithmetic only. Verify the prescribed dose, final concentration and pump precision independently. No drug-specific dosing recommendation. Weight is used only for per-kg units.",
    formula:
      "mcg/min = dose × (1000 if mg) × (1/60 if per hour) × (kg if per kg). mL/h = mcg/min × 60 / concentration (mcg/mL). Reverse: the same steps backwards.",
    fields: [
      {
        ...weight,
        label: "Weight (used only for per-kg units)",
        optional: true,
      },
      field(
        "amount",
        "Dose or rate (select direction first)",
        "see direction",
        0.000001,
        10000,
      ),
      field(
        "concentration",
        "Final concentration",
        "see concentration unit",
        0.000001,
        100000,
      ),
    ],
    choices: [
      {
        id: "direction",
        label: "Input → output",
        values: ["Dose → mL/h", "mL/h → dose"],
      },
      { id: "unit", label: "Dose unit", values: [...doseUnits] },
      {
        id: "concUnit",
        label: "Concentration unit",
        values: ["mcg/mL", "mg/mL"],
      },
    ],
    sources: [],
    calculate: (v) => {
      const unit = v.unit as DoseUnit;
      if (unit.includes("/kg/") && !(v.weight ?? "").trim())
        throw Error(`Enter the weight: ${unit} is a per-kg unit.`);
      const conc = n(v, "concentration") * (v.concUnit === "mg/mL" ? 1000 : 1);
      return [
        {
          label: "Converted value",
          value:
            v.direction === "Dose → mL/h"
              ? fmt(
                  rateFromDose(n(v, "amount"), unit, n(v, "weight"), conc),
                  "mL/h",
                )
              : fmt(
                  doseFromRate(n(v, "amount"), unit, n(v, "weight"), conc),
                  unit,
                ),
        },
      ];
    },
  },
  {
    id: "drip",
    kind: "clinical",
    title: "Vasoactive drip builder",
    scope:
      "Arithmetic on the v1 drip presets. Choose the drug, then either its v1 standard mix or your own bag (amount and volume). Doses are not limited; the v1 typical range is shown beside the result for reference. Verify the bag label, the prescribed dose and the pump independently.",
    formula:
      "Concentration = amount ÷ bag volume (mg mixes in mcg/mL, vasopressin in units/mL). Per minute = dose × weight (mcg/kg/min only) or dose (units/min) or dose × 1000 ÷ 60 (mg/hr → mcg/min). mL/h = per minute × 60 ÷ concentration. Reverse: dose = mL/h × concentration ÷ 60, undone the same way.",
    fields: [
      {
        ...weight,
        label: "Weight (needed for mcg/kg/min drugs)",
        optional: true,
      },
      {
        ...field(
          "amount",
          "Dose or pump rate (select direction first)",
          "see direction",
          0.000001,
          100000,
        ),
        unitFrom: (v) => {
          const preset = dripPreset(v.drug);
          if (!v.direction) return undefined;
          return v.direction === "Dose → mL/h"
            ? (preset?.unit ?? "dose unit")
            : "mL/h";
        },
      },
      {
        ...field(
          "mixAmount",
          "My mix: drug amount in the bag",
          "mg (units for vasopressin)",
          0.000001,
          100000,
        ),
        optional: true,
        unitFrom: (v) =>
          dripPreset(v.drug)
            ? dripUnits(dripPreset(v.drug)!).mixUnit
            : undefined,
      },
      {
        ...field("mixVolume", "My mix: bag volume", "mL", 0.1, 10000),
        optional: true,
      },
    ],
    choices: [
      {
        id: "drug",
        label: "Drug (v1 presets)",
        values: VASOACTIVE_DRUGS.map((d) => d.name),
      },
      { id: "mix", label: "Mix", values: ["v1 standard mix", "My mix"] },
      {
        id: "direction",
        label: "Input → output",
        values: ["Dose → mL/h", "mL/h → dose"],
      },
    ],
    sources: ["gas-v1"],
    calculate: (v) => {
      const preset = dripPreset(v.drug)!;
      const { base, mixUnit } = dripUnits(preset);
      let amount = preset.stdConc;
      let volume = preset.stdVolume;
      if (v.mix === "My mix") {
        if (!(v.mixAmount ?? "").trim() || !(v.mixVolume ?? "").trim())
          throw Error("Enter the drug amount and the bag volume for your mix.");
        amount = n(v, "mixAmount");
        volume = n(v, "mixVolume");
      }
      const conc = mixConcentration(preset, amount, volume);
      const weightKg = (v.weight ?? "").trim() ? n(v, "weight") : 0;
      const forward = v.direction === "Dose → mL/h";
      const dose = forward
        ? n(v, "amount")
        : dripDoseFromRate(preset, n(v, "amount"), weightKg, conc);
      const rate = forward
        ? dripRate(preset, dose, weightKg, conc)
        : n(v, "amount");
      const perMinute = dripPerMinute(preset, dose, weightKg);
      return [
        forward
          ? { label: "Pump rate", value: fmt(rate, "mL/h") }
          : { label: "Dose delivered", value: fmt(dose, preset.unit) },
        {
          label: "Mix",
          value: `${fmt(amount, mixUnit)} in ${fmt(volume, "mL")} = ${fmt(conc, `${base}/mL`)}`,
        },
        {
          label: "Total per minute",
          value:
            preset.unit === "mg/hr"
              ? `${fmt(perMinute, "mcg/min")} (${fmt(dose, "mg/h")})`
              : fmt(perMinute, `${base}/min`),
        },
        {
          label: "Typical range (v1)",
          value: `${preset.range} ${preset.unit}`,
        },
      ];
    },
  },
  {
    id: "dose-volume",
    kind: "arithmetic",
    title: "Dose to volume",
    scope:
      "Arithmetic only: the volume that contains a dose at a stated concentration. Check the vial label; no drug-specific dose is suggested.",
    formula:
      "Volume (mL) = dose (mg) / concentration (mg/mL). For a percent solution, mg/mL = percent × 10.",
    fields: [
      field("dose", "Dose", "mg", 0.000001, 100000),
      field("concentration", "Concentration", "mg/mL", 0.000001, 10000),
    ],
    sources: [],
    calculate: (v) => [
      {
        label: "Volume",
        value: fmt(doseToVolume(n(v, "dose"), n(v, "concentration")), "mL"),
      },
    ],
  },
  {
    id: "dilution",
    kind: "arithmetic",
    title: "Concentration & dilution",
    scope:
      "For compatible solutions only; confirm diluent, stability, aseptic preparation and final labeling with pharmacy. Percent refers to grams per 100 mL (w/v).",
    formula:
      "1% w/v = 10 mg/mL. C₁V₁ = C₂V₂; diluent volume = final volume − stock volume.",
    fields: [
      field("stock", "Stock concentration", "mg/mL", 0.0001, 1000),
      field("target", "Target concentration", "mg/mL", 0.0001, 1000),
      field("volume", "Final volume", "mL", 0.01, 10000),
    ],
    sources: [],
    calculate: (v) => {
      const r = dilution(n(v, "stock"), n(v, "target"), n(v, "volume"));
      return [
        { label: "Stock solution volume", value: fmt(r.stockMl, "mL") },
        { label: "Diluent volume", value: fmt(r.diluentMl, "mL") },
        { label: "Total drug in final container", value: fmt(r.totalMg, "mg") },
        {
          label: "Percent conversion example",
          value: `0.5% = ${percentToMgMl(0.5)} mg/mL`,
        },
      ];
    },
  },
  {
    id: "blood",
    kind: "clinical",
    title: "Allowable blood loss model",
    scope:
      "Mathematical estimate using an explicitly supplied estimated blood volume (EBV). Not a transfusion threshold or a prediction of tolerated hemorrhage. No hidden age/sex blood-volume coefficient.",
    formula:
      "EBV × (initial Hct − target Hct) / average Hct, where average Hct = (initial + target) / 2 (Barash 9e ch 17). This simplified model assumes homogeneous volume replacement and does not model ongoing physiologic changes. Morgan & Mikhail 7e ch 51 reaches a similar figure by another route: red-cell volume lost to the target × 3.",
    fields: [
      field("ebv", "Clinician-estimated blood volume", "mL", 1, 20000),
      field("initial", "Initial hematocrit", "%", 0.1, 100),
      field("target", "Target hematocrit", "%", 0.1, 100),
    ],
    sources: ["barash9-ch17", "mm7-ch51"],
    calculate: (v) => [
      {
        label: "Model estimate",
        value: fmt(
          bloodLoss(n(v, "ebv"), n(v, "initial"), n(v, "target")),
          "mL",
        ),
      },
    ],
  },
  {
    id: "lidocaine",
    kind: "clinical",
    title: "Lidocaine single-dose label ceiling",
    scope:
      "Normal healthy adults only, app domain 30–200 kg. This is a labeled ceiling, not a recommended dose or assurance against toxicity. Not for children, pregnancy, frailty, organ dysfunction, infusion, repeated dosing or mixed local anesthetics.",
    formula:
      "Without epinephrine: lower of 4.5 mg/kg and 300 mg. With epinephrine: lower of 7 mg/kg and 500 mg. Concentration (%) × 10 = mg/mL. Volume rounded downward to 0.01 mL.",
    confirm:
      "I confirmed a normal healthy adult, single-agent single-dose use, no prior local anesthetic exposure and the exact product/formulation.",
    fields: [
      { ...weight, min: 30, max: 200 },
      field("percent", "Verified lidocaine concentration", "% w/v", 0.1, 4),
    ],
    choices: [
      {
        id: "epi",
        label: "Product contains epinephrine",
        values: ["No", "Yes"],
      },
    ],
    sources: ["lidocaine"],
    calculate: (v) => {
      const mg = lidocaineCeiling(n(v, "weight"), v.epi === "Yes");
      return [
        { label: "Label ceiling (not a target dose)", value: fmt(mg, "mg") },
        {
          label: "Equivalent volume at entered concentration",
          value: `${roundDown(mg / percentToMgMl(n(v, "percent")))} mL`,
        },
      ];
    },
  },
  {
    id: "hemodynamics",
    kind: "clinical",
    title: "Hemodynamic arithmetic",
    scope:
      "Adult arithmetic with measured inputs. Estimated MAP assumes a conventional arterial waveform. SVR/PVR require appropriate measured pressures and cardiac output; they do not establish a diagnosis.",
    formula:
      "MAP ≈ (SBP + 2 × DBP)/3. CI = CO/BSA. SVR = 80 × (MAP − CVP)/CO. PVR = 80 × (mPAP − PAWP)/CO.",
    fields: [
      field("sbp", "Systolic pressure", "mmHg", 1, 350),
      field("dbp", "Diastolic pressure", "mmHg", 0, 250, true),
      field("cvp", "Central venous pressure", "mmHg", 0, 60, true),
      field("co", "Cardiac output", "L/min", 0.1, 30),
      field("bsa", "Body surface area", "m²", 0.2, 4),
      field("mpap", "Mean pulmonary artery pressure", "mmHg", 1, 150),
      field("pawp", "Pulmonary artery wedge pressure", "mmHg", 0, 100, true),
    ],
    sources: ["mm7-ch5", "mm7-ch20"],
    calculate: (v) => {
      if (n(v, "sbp") <= n(v, "dbp"))
        throw Error("Systolic pressure must exceed diastolic pressure.");
      const map = (n(v, "sbp") + 2 * n(v, "dbp")) / 3;
      if (map <= n(v, "cvp") || n(v, "mpap") < n(v, "pawp"))
        throw Error(
          "Check pressure gradients; values are outside this tool’s supported domain.",
        );
      return [
        { label: "Estimated MAP", value: fmt(map, "mmHg") },
        {
          label: "Cardiac index",
          value: fmt(n(v, "co") / n(v, "bsa"), "L/min/m²"),
        },
        {
          label: "SVR",
          value: fmt((80 * (map - n(v, "cvp"))) / n(v, "co"), "dyn·s/cm⁵"),
        },
        {
          label: "PVR",
          value: fmt(
            (80 * (n(v, "mpap") - n(v, "pawp"))) / n(v, "co"),
            "dyn·s/cm⁵",
          ),
        },
      ];
    },
  },
  {
    id: "ventilation",
    kind: "arithmetic",
    title: "Ventilation arithmetic",
    scope:
      "Arithmetic only. No automatic ventilator prescription, recruitment recommendation or ARDS classification. P/F depends on oxygen delivery and measurement conditions.",
    formula:
      "Minute ventilation (L/min) = tidal volume (mL) × respiratory rate / 1000. P/F = PaO₂ / (FiO₂ percent / 100).",
    fields: [
      field("vt", "Tidal volume", "mL", 1, 1500),
      field("rr", "Respiratory rate", "breaths/min", 1, 100),
      field("pao2", "Arterial oxygen partial pressure", "mmHg", 1, 700),
      field("fio2", "Inspired oxygen", "%", 21, 100),
    ],
    sources: [],
    calculate: (v) => [
      {
        label: "Minute ventilation",
        value: fmt((n(v, "vt") * n(v, "rr")) / 1000, "L/min"),
      },
      {
        label: "P/F ratio",
        value: fmt(n(v, "pao2") / (n(v, "fio2") / 100), "mmHg"),
      },
    ],
  },
  {
    id: "lung-protective",
    kind: "clinical",
    title: "Tidal volume by predicted weight; driving pressure",
    scope:
      "Adults, height 152.4–220 cm. Tidal volume is computed from predicted (not actual) body weight at the mL/kg you enter; the ARDS Network trial used 6 mL/kg PBW with plateau pressure 30 cm H₂O or less in ARDS. Driving pressure needs a plateau pressure measured with an end-inspiratory pause in a patient not breathing actively. Arithmetic, not a ventilator prescription.",
    formula:
      "PBW (kg) = 50 (male) or 45.5 (female) + 0.91 × (height cm − 152.4). VT (mL) = mL/kg × PBW. Driving pressure ΔP (cm H₂O) = plateau − PEEP. Static compliance (mL/cm H₂O) = VT delivered ÷ ΔP.",
    fields: [
      field("height", "Height", "cm", 152.4, 220),
      field("mlkg", "Tidal volume per kg of PBW", "mL/kg", 1, 15),
      {
        ...field("plateau", "Plateau pressure (optional)", "cm H₂O", 1, 80),
        optional: true,
      },
      {
        ...field("peep", "PEEP (optional)", "cm H₂O", 0, 40, true),
        optional: true,
      },
      {
        ...field(
          "vt",
          "Delivered tidal volume (optional; for compliance)",
          "mL",
          50,
          2000,
        ),
        optional: true,
      },
    ],
    choices: [
      { id: "sex", label: "Sex (for PBW)", values: ["male", "female"] },
    ],
    sources: ["pbw", "mm7-ch58", "amato-dp"],
    calculate: (v) => {
      const pbw = predictedBodyWeight(
        n(v, "height"),
        v.sex as "male" | "female",
      );
      const vt = tidalVolumeForPbw(pbw, n(v, "mlkg"));
      const out = [
        {
          label: "Predicted body weight",
          value: fmt(Number(pbw.toFixed(1)), "kg"),
        },
        {
          label: `Tidal volume at ${n(v, "mlkg")} mL/kg PBW`,
          value: fmt(Math.round(vt), "mL"),
        },
        {
          label: "For reference: 6 and 8 mL/kg PBW",
          value: `${Math.round(6 * pbw)} mL and ${Math.round(8 * pbw)} mL`,
        },
      ];
      const has = (id: string) => (v[id] ?? "").trim() !== "";
      if (has("plateau") || has("peep")) {
        if (!has("plateau") || !has("peep"))
          throw Error(
            "Enter both plateau pressure and PEEP for driving pressure.",
          );
        const dp = drivingPressure(n(v, "plateau"), n(v, "peep"));
        out.push({
          label: "Driving pressure (plateau − PEEP)",
          value: fmt(dp, "cm H₂O"),
        });
        const delivered = has("vt") ? n(v, "vt") : vt;
        out.push({
          label: has("vt")
            ? "Static compliance (delivered VT ÷ ΔP)"
            : "Static compliance (computed VT ÷ ΔP)",
          value: fmt(
            Number(staticCompliance(delivered, dp).toFixed(1)),
            "mL/cm H₂O",
          ),
        });
      }
      return out;
    },
  },
  {
    id: "neuraxial-dose",
    kind: "clinical",
    title: "Neuraxial dose contents",
    scope:
      "What a syringe or test dose contains: local anesthetic in mg, epinephrine in mcg and opioid in mcg, from the concentration and volume you enter. Arithmetic on the label; usual obstetric volumes are shown for reference.",
    formula:
      "Local anesthetic (mg) = percent × 10 × mL. Epinephrine 1:200,000 = 5 mcg/mL and 1:400,000 = 2.5 mcg/mL (1 g in that many mL); mcg = mcg/mL × mL. Opioid (mcg) = mcg/mL × mL.",
    fields: [
      field("percent", "Local anesthetic concentration", "%", 0.01, 10),
      field("volume", "Volume", "mL", 0.1, 60),
      {
        ...field(
          "opioid",
          "Opioid in the solution (optional)",
          "mcg/mL",
          0,
          100,
          true,
        ),
        optional: true,
      },
    ],
    choices: [
      { id: "epi", label: "Epinephrine", values: [...epinephrineRatios] },
    ],
    sources: ["chestnut6-ch23", "chestnut6-ch26"],
    calculate: (v) => {
      const opioid = (v.opioid ?? "").trim() ? n(v, "opioid") : 0;
      const c = doseContents(
        n(v, "percent"),
        n(v, "volume"),
        v.epi as EpinephrineRatio,
        opioid,
      );
      const out = [{ label: "Local anesthetic", value: fmt(c.localMg, "mg") }];
      if (v.epi !== "none")
        out.push({ label: "Epinephrine", value: fmt(c.epinephrineMcg, "mcg") });
      if (opioid > 0)
        out.push({ label: "Opioid", value: fmt(c.opioidMcg, "mcg") });
      out.push({
        label: "Usual volumes (Chestnut 6e)",
        value:
          "Labor epidural initiation 10–15 mL (Table 23.2); cesarean epidural anesthesia 15–25 mL (Table 26.7)",
      });
      return out;
    },
  },
  {
    id: "labor-epidural",
    kind: "clinical",
    title: "Labor epidural pump: drug per hour",
    scope:
      "Volume, local anesthetic and opioid delivered in one hour from the basal rate, programmed intermittent boluses (PIEB) and patient-controlled boluses (PCEA) you enter. Example settings from Chestnut 6e are shown beside the result; local protocols set the pump.",
    formula:
      "PIEB mL/h = bolus mL × 60 ÷ interval min. PCEA mL/h = bolus mL × boluses given in the hour. Total mL/h = basal + PIEB + PCEA. Local anesthetic mg/h = percent × 10 × mL/h. Opioid mcg/h = mcg/mL × mL/h.",
    fields: [
      field("percent", "Local anesthetic concentration", "%", 0.01, 2),
      field(
        "opioid",
        "Opioid in the solution (0 if none)",
        "mcg/mL",
        0,
        100,
        true,
      ),
      field("basal", "Basal infusion (0 if none)", "mL/h", 0, 50, true),
      {
        ...field("piebMl", "PIEB bolus (optional)", "mL", 0.5, 30),
        optional: true,
      },
      {
        ...field("piebMin", "PIEB interval (optional)", "min", 5, 240),
        optional: true,
      },
      {
        ...field("pceaMl", "PCEA bolus (optional)", "mL", 0.5, 30),
        optional: true,
      },
      {
        ...field(
          "pceaCount",
          "PCEA boluses given in the hour (optional)",
          "boluses",
          0,
          12,
          true,
        ),
        optional: true,
      },
    ],
    choices: [
      {
        id: "agent",
        label: "Local anesthetic",
        values: ["bupivacaine", "ropivacaine"],
      },
    ],
    sources: ["chestnut6-ch23"],
    calculate: (v) => {
      const has = (id: string) => (v[id] ?? "").trim() !== "";
      const opt = (id: string) => (has(id) ? n(v, id) : undefined);
      const r = laborPumpHourly({
        percent: n(v, "percent"),
        opioidMcgPerMl: n(v, "opioid"),
        basalMlH: n(v, "basal"),
        piebMl: opt("piebMl"),
        piebIntervalMin: opt("piebMin"),
        pceaMl: opt("pceaMl"),
        pceaPerHour: opt("pceaCount"),
      });
      const usual =
        v.agent === "ropivacaine"
          ? "ropivacaine 0.08–0.2%"
          : "bupivacaine 0.05–0.125%";
      return [
        { label: "Volume per hour", value: fmt(r.volumeMlH, "mL/h") },
        { label: `${v.agent} per hour`, value: fmt(r.localMgH, "mg/h") },
        { label: "Opioid per hour", value: fmt(r.opioidMcgH, "mcg/h") },
        {
          label: "Examples (Chestnut 6e Tables 23.5–23.7)",
          value: `Maintenance ${usual} with fentanyl 1.5–3 mcg/mL; continuous infusion usually 8–15 mL/h; PIEB 5–10 mL every 30–60 min; PCEA 5–10 mL, lockout 10–15 min`,
        },
      ];
    },
  },
  {
    id: "fluid",
    kind: "clinical",
    title: "4–2–1 educational arithmetic",
    scope:
      "Historical maintenance arithmetic, 10–80 kg. This is not a perioperative fluid prescription. NPO deficit and automatic staged replacement have been removed. Individualize fluids to physiology and local guidance.",
    formula:
      "4 mL/kg/h for the first 10 kg + 2 for the next 10 kg + 1 for each kg above 20.",
    fields: [{ ...weight, min: 10, max: 80 }],
    sources: ["mm7-ch51"],
    calculate: (v) => [
      {
        label: "Educational formula result",
        value: fmt(maintenance421(n(v, "weight")), "mL/h"),
      },
    ],
  },
  {
    id: "alveolar-gas",
    kind: "clinical",
    title: "Alveolar gas and A–a gradient",
    scope:
      "Arithmetic with measured inputs at body temperature (water vapor 47 mm Hg). RQ is rarely measured; enter the value you assume. The A–a gradient normally rises with age (M&M 7e ch 23: under 15 mm Hg, up to 20–30 with age). Not a diagnosis.",
    formula:
      "PAO₂ = (PB − 47) × FiO₂ − PaCO₂ / RQ. A–a gradient = PAO₂ − PaO₂. a/A ratio = PaO₂ / PAO₂.",
    fields: [
      field("pb", "Barometric pressure", "mmHg", 200, 1100),
      field("fio2", "Inspired oxygen", "%", 21, 100),
      field("paco2", "Arterial CO₂ (PaCO₂)", "mmHg", 1, 200),
      field("rq", "Respiratory quotient (RQ)", "ratio", 0.5, 1.5),
      field("pao2", "Arterial oxygen (PaO₂)", "mmHg", 1, 700),
    ],
    sources: ["mm7-ch23", "barash9-app1"],
    calculate: (v) => {
      const pA = alveolarO2(
        n(v, "pb"),
        n(v, "fio2") / 100,
        n(v, "paco2"),
        n(v, "rq"),
      );
      if (pA <= 0)
        throw Error(
          "These values give an alveolar O₂ of 0 or less, which is not possible: check the pressure, FiO₂, PaCO₂ and RQ.",
        );
      if (n(v, "pao2") > pA)
        throw Error(
          `PaO₂ is above the alveolar O₂ these values give (${fmt(pA, "mmHg")}), which is not possible: check FiO₂, PaCO₂, RQ and PaO₂.`,
        );
      return [
        { label: "Alveolar O₂ (PAO₂)", value: fmt(pA, "mmHg") },
        { label: "A–a gradient", value: fmt(pA - n(v, "pao2"), "mmHg") },
        { label: "a/A ratio", value: fmt(n(v, "pao2") / pA, "") },
      ];
    },
  },
  {
    id: "oxygen",
    kind: "clinical",
    title: "Oxygen content and delivery",
    scope:
      "Arithmetic with measured hemoglobin, saturation, PaO₂ and cardiac output. The two textbooks use slightly different constants; the one chosen is shown in the result.",
    formula:
      "CaO₂ (mL/dL) = Hb × k × SaO₂ + d × PaO₂, with k = 1.31 and d = 0.003 (Morgan & Mikhail 7e) or k = 1.34 and d = 0.0031 (Barash 9e). DO₂ (mL/min) = CaO₂ × CO × 10.",
    fields: [
      field("hb", "Hemoglobin", "g/dL", 1, 25),
      field("sao2", "Arterial saturation (SaO₂)", "%", 1, 100),
      field("pao2", "Arterial oxygen (PaO₂)", "mmHg", 1, 700),
      field("co", "Cardiac output", "L/min", 0.1, 30),
    ],
    choices: [
      {
        id: "constants",
        label: "Constants",
        values: Object.keys(o2Constants),
      },
    ],
    sources: ["mm7-ch23", "barash9-app1"],
    calculate: (v) => {
      const which = v.constants as O2Constants;
      const ca = o2Content(n(v, "hb"), n(v, "sao2") / 100, n(v, "pao2"), which);
      return [
        { label: "Arterial O₂ content (CaO₂)", value: fmt(ca, "mL/dL") },
        {
          label: "O₂ delivery (DO₂)",
          value: fmt(o2Delivery(ca, n(v, "co")), "mL/min"),
        },
        { label: "Constants used", value: which },
      ];
    },
  },
  {
    id: "shunt",
    kind: "clinical",
    title: "Shunt fraction (venous admixture)",
    scope:
      "Needs a mixed venous sample (pulmonary artery catheter) and an alveolar O₂ estimate for end-capillary blood, assumed 100% saturated (M&M 7e ch 23). Assumes all shunting is intrapulmonary. Uses the Morgan & Mikhail constants.",
    formula:
      "Qs/Qt = (Cc′O₂ − CaO₂) / (Cc′O₂ − CvO₂); each content = Hb × 1.31 × saturation + 0.003 × PO₂, with Pc′O₂ = PAO₂ and Sc′O₂ = 100%.",
    fields: [
      field("hb", "Hemoglobin", "g/dL", 1, 25),
      field(
        "pAo2",
        "Alveolar O₂ (PAO₂, from the alveolar gas tool)",
        "mmHg",
        1,
        700,
      ),
      field("pao2", "Arterial oxygen (PaO₂)", "mmHg", 1, 700),
      field("sao2", "Arterial saturation (SaO₂)", "%", 1, 100),
      field("pvo2", "Mixed venous oxygen (PvO₂)", "mmHg", 1, 100),
      field("svo2", "Mixed venous saturation (SvO₂)", "%", 1, 100),
    ],
    sources: ["mm7-ch23", "barash9-app1"],
    calculate: (v) => {
      const k = "Morgan & Mikhail 7e (1.31; 0.003)" as const;
      const cc = o2Content(n(v, "hb"), 1, n(v, "pAo2"), k);
      const ca = o2Content(n(v, "hb"), n(v, "sao2") / 100, n(v, "pao2"), k);
      const cv = o2Content(n(v, "hb"), n(v, "svo2") / 100, n(v, "pvo2"), k);
      return [
        {
          label: "Shunt fraction (Qs/Qt)",
          value: fmt(shuntFraction(cc, ca, cv) * 100, "%"),
        },
        {
          label: "Cc′O₂ · CaO₂ · CvO₂",
          value: `${fmt(cc, "")}· ${fmt(ca, "")}· ${fmt(cv, "mL/dL")}`,
        },
      ];
    },
  },
  {
    id: "dead-space",
    kind: "clinical",
    title: "Dead space fraction (Bohr)",
    scope:
      "Uses arterial CO₂ in place of alveolar CO₂, as is usual clinically; mixed expired CO₂ comes from collected expired gas, not end-tidal CO₂. Normally about one third (M&M 7e ch 23; Barash 9e: 0.33).",
    formula: "VD/VT = (PaCO₂ − PECO₂) / PaCO₂.",
    fields: [
      field("paco2", "Arterial CO₂ (PaCO₂)", "mmHg", 1, 200),
      field("peco2", "Mixed expired CO₂ (PECO₂)", "mmHg", 0, 200, true),
    ],
    sources: ["mm7-ch23", "barash9-app1"],
    calculate: (v) => [
      {
        label: "Dead space fraction (VD/VT)",
        value: fmt(deadSpaceFraction(n(v, "paco2"), n(v, "peco2")), ""),
      },
    ],
  },
  {
    id: "cerebral-perfusion",
    kind: "clinical",
    title: "Cerebral perfusion pressure",
    scope:
      "Arithmetic with measured MAP, ICP and CVP; the larger of ICP and CVP is subtracted (M&M 7e ch 26). Normally 80–100 mm Hg. Not a treatment target.",
    formula: "CPP = MAP − ICP, or MAP − CVP when CVP is greater than ICP.",
    fields: [
      field("map", "Mean arterial pressure", "mmHg", 1, 250),
      field("icp", "Intracranial pressure", "mmHg", 0, 100, true),
      field("cvp", "Central venous pressure", "mmHg", 0, 60, true),
    ],
    sources: ["mm7-ch26"],
    calculate: (v) => {
      const r = cerebralPerfusion(n(v, "map"), n(v, "icp"), n(v, "cvp"));
      return [
        { label: "Cerebral perfusion pressure", value: fmt(r.cpp, "mmHg") },
        { label: "Subtracted", value: r.uses },
      ];
    },
  },
  {
    id: "coronary-perfusion",
    kind: "clinical",
    title: "Coronary perfusion pressure",
    scope:
      "Left coronary perfusion pressure from measured arterial diastolic pressure and LVEDP (or a measured surrogate such as wedge pressure, stated as such). M&M 7e ch 20.",
    formula:
      "Coronary perfusion pressure = arterial diastolic pressure − LVEDP.",
    fields: [
      field("dbp", "Arterial diastolic pressure", "mmHg", 0, 250, true),
      field(
        "lvedp",
        "Left ventricular end-diastolic pressure",
        "mmHg",
        0,
        60,
        true,
      ),
    ],
    sources: ["mm7-ch20"],
    calculate: (v) => [
      {
        label: "Coronary perfusion pressure",
        value: fmt(coronaryPerfusion(n(v, "dbp"), n(v, "lvedp")), "mmHg"),
      },
    ],
  },
  {
    id: "ebv",
    kind: "clinical",
    title: "Estimated blood volume",
    scope:
      "Average blood volumes by age group from one textbook table; you choose the line. An estimate for planning arithmetic, not a measurement. Use the result in the allowable blood loss model if you wish.",
    formula:
      "EBV (mL) = weight (kg) × the chosen mL/kg (Morgan & Mikhail 7e Table 51–5).",
    fields: [field("weight", "Measured weight", "kg", 0.3, 300)],
    choices: [
      {
        id: "line",
        label: "Table 51–5 line",
        values: Object.keys(bloodVolumeCoefficients),
      },
    ],
    sources: ["mm7-ch51"],
    calculate: (v) => [
      {
        label: "Estimated blood volume",
        value: fmt(
          estimatedBloodVolume(n(v, "weight"), v.line as BloodVolumeLine),
          "mL",
        ),
      },
      { label: "Coefficient used", value: v.line },
    ],
  },
  {
    id: "transfusion",
    kind: "clinical",
    title: "Expected rise after red cells",
    scope:
      "Textbook rules of thumb for an adult without ongoing bleeding. The measured result after transfusion is what counts; this does not set a transfusion threshold.",
    formula:
      "Adult units: each unit raises Hb about 1 g/dL and Hct 2%–3%. By volume: 10 mL/kg raises Hb about 3 g/dL and Hct about 10% (Morgan & Mikhail 7e ch 51).",
    fields: [
      field("hb", "Current hemoglobin", "g/dL", 1, 25),
      field("hct", "Current hematocrit", "%", 1, 75),
      field(
        "amount",
        "Amount (units, or mL/kg; see basis)",
        "units or mL/kg",
        0.1,
        40,
      ),
    ],
    choices: [
      {
        id: "basis",
        label: "Basis",
        values: ["Adult units", "mL/kg of red cells"],
      },
    ],
    sources: ["mm7-ch51"],
    calculate: (v) => {
      const possible = (hct: number) => {
        if (hct > 100)
          throw Error(
            "The expected hematocrit is above 100%, which is not possible: check the hematocrit, the amount and its basis.",
          );
      };
      if (v.basis === "Adult units") {
        const r = expectedRiseAdultUnits(n(v, "amount"));
        possible(n(v, "hct") + r.hctHigh);
        return [
          {
            label: "Expected hemoglobin",
            value: fmt(n(v, "hb") + r.hb, "g/dL"),
          },
          {
            label: "Expected hematocrit",
            value: `${fmt(n(v, "hct") + r.hctLow, "")}to ${fmt(n(v, "hct") + r.hctHigh, "%")}`,
          },
        ];
      }
      const r = expectedRiseByVolume(n(v, "amount"));
      possible(n(v, "hct") + r.hct);
      return [
        { label: "Expected hemoglobin", value: fmt(n(v, "hb") + r.hb, "g/dL") },
        { label: "Expected hematocrit", value: fmt(n(v, "hct") + r.hct, "%") },
      ];
    },
  },
  {
    id: "local-max",
    kind: "clinical",
    title: "Local anesthetic maximum by product",
    scope:
      "Shows both published limits and uses the lower: mg/kg (Morgan & Mikhail 7e Table 16–3) and the recommended maximum single dose in mg (Barash 9e Table 22–9). Both books warn that the safe dose depends on the patient, block site and injection rate; doses of different local anesthetics add up. Not a recommendation for any block.",
    formula:
      "Lower of (mg/kg × kg) and the mg cap for the product. Volume (mL) = that dose / (percent × 10 mg/mL).",
    fields: [
      field("weight", "Measured weight", "kg", 1, 300),
      field("percent", "Concentration", "% w/v", 0.01, 10),
    ],
    choices: [
      { id: "product", label: "Product", values: Object.keys(localProducts) },
    ],
    sources: ["mm7-ch16", "barash9-ch22"],
    calculate: (v) => {
      const r = localMaximum(
        n(v, "weight"),
        v.product as LocalProduct,
        n(v, "percent"),
      );
      return [
        { label: "By weight (mg/kg × kg)", value: fmt(r.byWeightMg, "mg") },
        { label: "Absolute cap", value: fmt(r.capMg, "mg") },
        {
          label: `Lower of the two (${r.limitedBy})`,
          value: fmt(r.lowerMg, "mg"),
        },
        { label: "Volume at this concentration", value: fmt(r.volumeMl, "mL") },
      ];
    },
  },
  {
    id: "corrected-sodium",
    kind: "clinical",
    title: "Sodium corrected for glucose",
    scope:
      "Hyperglycemia lowers measured sodium by drawing water into the plasma (M&M 7e ch 35). Enter your laboratory's normal glucose as the reference; the book gives the rate, not a reference value.",
    formula:
      "Corrected Na = measured Na + 1.6 × (glucose − reference glucose) / 100 (mEq/L; glucose in mg/dL).",
    fields: [
      field("na", "Measured sodium", "mEq/L", 80, 200),
      field("glucose", "Glucose", "mg/dL", 10, 3000),
      field("ref", "Reference (normal) glucose", "mg/dL", 50, 200),
    ],
    sources: ["mm7-ch35"],
    calculate: (v) => [
      {
        label: "Corrected sodium",
        value: fmt(
          correctedSodium(n(v, "na"), n(v, "glucose"), n(v, "ref")),
          "mEq/L",
        ),
      },
    ],
  },
  {
    id: "corrected-calcium",
    kind: "clinical",
    title: "Calcium corrected for albumin",
    scope:
      "An estimate of total calcium at a normal albumin. M&M 7e ch 49: hypocalcemia should be diagnosed on ionized calcium; correct total calcium only when ionized calcium is not available. Enter your laboratory's normal albumin as the reference.",
    formula:
      "Corrected total Ca = measured Ca + k × (reference albumin − albumin), with k = 0.8 to 1.0 mg/dL per g/dL; both ends shown.",
    fields: [
      field("ca", "Measured total calcium", "mg/dL", 1, 20),
      field("albumin", "Albumin", "g/dL", 0.5, 7),
      field("ref", "Reference (normal) albumin", "g/dL", 2, 6),
    ],
    sources: ["mm7-ch49"],
    calculate: (v) => {
      const r = correctedCalcium(n(v, "ca"), n(v, "albumin"), n(v, "ref"));
      if (Math.min(r.low, r.high) <= 0)
        throw Error(
          "These values give a calcium of 0 or less, which is not possible: check the calcium and both albumins.",
        );
      return [
        {
          label: "Corrected total calcium (k 0.8 to 1.0)",
          value: `${fmt(r.low, "")}to ${fmt(r.high, "mg/dL")}`,
        },
      ];
    },
  },
  {
    id: "mac-age",
    kind: "clinical",
    title: "Age-adjusted MAC",
    scope:
      "M&M 7e ch 8: MAC falls about 6% per decade of age for every volatile agent. Enter the MAC from your reference and the age it refers to; other factors (temperature, drugs, pregnancy) also change MAC and are not modeled.",
    formula:
      "MAC at age = reference MAC × 0.94 ^ ((age − reference age) / 10).",
    fields: [
      field("mac", "Reference MAC", "% atm", 0.01, 200),
      field("ref", "Age the reference MAC refers to", "years", 0, 100, true),
      field("age", "Patient age", "years", 0, 110, true),
    ],
    sources: ["mm7-ch8"],
    calculate: (v) => [
      {
        label: "Age-adjusted MAC",
        value: fmt(
          ageAdjustedMac(n(v, "mac"), n(v, "ref"), n(v, "age")),
          "% atm",
        ),
      },
    ],
  },
  {
    id: "cylinder",
    kind: "clinical",
    title: "Oxygen cylinder time",
    scope:
      "Oxygen is a compressed gas, so content falls in proportion to pressure (M&M 7e ch 2). Enter the full capacity and pressure from the cylinder label: E-cylinders hold 625–700 L at 1800–2200 psig depending on the manufacturer (Table 2–1). Not for nitrous oxide, which is a liquid in the cylinder.",
    formula:
      "Liters left = full capacity × (pressure / full pressure). Minutes = liters left / flow.",
    fields: [
      field("psig", "Cylinder pressure now", "psig", 0, 3000, true),
      field("flow", "Oxygen flow", "L/min", 0.1, 100),
      field("capacity", "Full capacity (from the label)", "L", 1, 10000),
      field("full", "Full pressure (from the label)", "psig", 100, 3000),
    ],
    sources: ["mm7-ch2"],
    calculate: (v) => {
      if (n(v, "psig") > n(v, "full"))
        throw Error(
          "The pressure now is above the full pressure: check the gauge and the cylinder label.",
        );
      const r = cylinderMinutes(
        n(v, "psig"),
        n(v, "flow"),
        n(v, "capacity"),
        n(v, "full"),
      );
      return [
        { label: "Oxygen left", value: fmt(r.liters, "L") },
        { label: "Time at this flow", value: fmt(r.minutes, "min") },
      ];
    },
  },
  {
    id: "stop-bang",
    kind: "clinical",
    title: "STOP-Bang",
    scope:
      "Screening for obstructive sleep apnea in adults, not a diagnosis and not a difficult-airway predictor. Every question must be answered: an unanswered question never counts as no.",
    formula:
      "One point per yes (0–8). 0–2 low, 5–8 high; 3–4 intermediate unless at least 2 of the four STOP questions are yes together with BMI over 35, male sex or neck over 40 cm, which is high (Chung et al., Chest 2016).",
    fields: [],
    choices: [
      { id: "snoring", label: "Snoring loudly", values: ["Yes", "No"] },
      {
        id: "tired",
        label: "Tired, fatigued or sleepy in the daytime",
        values: ["Yes", "No"],
      },
      {
        id: "observed",
        label: "Observed to stop breathing or choke during sleep",
        values: ["Yes", "No"],
      },
      {
        id: "pressure",
        label: "High blood pressure, treated or not",
        values: ["Yes", "No"],
      },
      { id: "bmi", label: "BMI over 35 kg/m²", values: ["Yes", "No"] },
      { id: "age", label: "Age over 50", values: ["Yes", "No"] },
      {
        id: "neck",
        label: "Neck circumference over 40 cm",
        values: ["Yes", "No"],
      },
      { id: "male", label: "Male sex", values: ["Yes", "No"] },
    ],
    sources: ["stop"],
    calculate: (v) => {
      const r = stopBang(
        [
          "snoring",
          "tired",
          "observed",
          "pressure",
          "bmi",
          "age",
          "neck",
          "male",
        ].map((k) => v[k] === "Yes"),
      );
      if (!r) throw Error("Answer every question.");
      return [
        { label: "Score", value: `${r.score} of 8` },
        { label: "Screening result", value: r.risk },
      ];
    },
  },
  {
    id: "burns",
    kind: "clinical",
    title: "Burn fluid arithmetic",
    scope:
      "Count second- and third-degree burns only (rule of nines); first-degree burns are left out. Times run from the injury, not from arrival. Urine output guides the rate; the formula sets the starting volume. Balanced crystalloid is preferred (M&M 7e ch 39). Watch for fluid creep.",
    formula:
      "First 24 h = k × kg × % TBSA, with k = 4 mL (Parkland) or 2 mL (modified Brooke): half in the first 8 h, half over the next 16 h. Second 24 h: half the first day's volume.",
    fields: [
      field("weight", "Measured weight", "kg", 1, 300),
      field("tbsa", "Burned area, second and third degree", "% TBSA", 1, 100),
      field("age", "Age", "years", 0, 110, true),
    ],
    choices: [
      { id: "formula", label: "Formula", values: Object.keys(burnFormulas) },
    ],
    sources: ["mm7-ch39"],
    calculate: (v) => {
      const r = burnFluids(
        n(v, "weight"),
        n(v, "tbsa"),
        v.formula as BurnFormula,
      );
      return [
        { label: "First 24 h", value: fmt(r.first24, "mL") },
        {
          label: "First 8 h from injury",
          value: `${fmt(r.first8h, "mL")} (${fmt(r.rateFirst8h, "mL/h")})`,
        },
        {
          label: "Next 16 h",
          value: `${fmt(r.next16h, "mL")} (${fmt(r.rateNext16h, "mL/h")})`,
        },
        { label: "Second 24 h", value: fmt(r.second24, "mL") },
        {
          label: "Urine output target",
          value: urineTarget(n(v, "weight"), n(v, "age")),
        },
      ];
    },
  },
  {
    id: "rcri",
    kind: "clinical",
    title: "Revised Cardiac Risk Index",
    scope:
      "Derived in patients aged 50 or more having elective major noncardiac surgery; rates are major cardiac complications in that study's cohorts. The ACC/AHA approach combines it with the surgical risk and, when risk is elevated, functional capacity (M&M 7e ch 21). Every factor must be answered.",
    formula:
      "One point per factor (0–6). Major cardiac complication rate for 0, 1, 2, ≥3 factors: derivation cohort 0.5%, 1.3%, 4%, 9%; validation cohort 0.4%, 0.9%, 7%, 11% (Lee et al., Circulation 1999).",
    fields: [],
    choices: [
      {
        id: "surgery",
        label:
          "High-risk surgery (intraperitoneal, intrathoracic or suprainguinal vascular)",
        values: ["Yes", "No"],
      },
      {
        id: "ihd",
        label: "History of ischemic heart disease",
        values: ["Yes", "No"],
      },
      {
        id: "chf",
        label: "History of congestive heart failure",
        values: ["Yes", "No"],
      },
      {
        id: "cvd",
        label: "History of cerebrovascular disease",
        values: ["Yes", "No"],
      },
      {
        id: "insulin",
        label: "Preoperative treatment with insulin",
        values: ["Yes", "No"],
      },
      {
        id: "creatinine",
        label: "Preoperative creatinine over 2.0 mg/dL",
        values: ["Yes", "No"],
      },
    ],
    sources: ["lee-rcri", "mm7-ch21"],
    calculate: (v) => {
      const r = rcri(
        ["surgery", "ihd", "chf", "cvd", "insulin", "creatinine"].map((k) =>
          v[k] === "Yes" ? true : v[k] === "No" ? false : null,
        ),
      );
      if (!r) throw Error("Answer every factor.");
      return [
        { label: "Factors present", value: `${r.count} of 6` },
        { label: "Complication rate, derivation cohort", value: r.derivation },
        { label: "Complication rate, validation cohort", value: r.validation },
      ];
    },
  },
  {
    id: "apfel",
    kind: "clinical",
    title: "Apfel PONV risk",
    scope:
      "Adults having general anesthesia. Category and prophylaxis follow the Fifth PONV consensus (2026); choose agents by your institution's protocol. Children use a different score (POVOC). Every factor must be answered.",
    formula:
      "One point each: female, history of PONV or motion sickness, nonsmoker, postoperative opioids. Risk about 10, 20, 40, 60, 80% for 0–4 points; low 0, medium 1–2, high 3–4. Prophylaxis: two interventions at any risk; at high risk also reduce baseline risk.",
    fields: [],
    choices: [
      { id: "female", label: "Female sex", values: ["Yes", "No"] },
      {
        id: "history",
        label: "History of PONV or motion sickness",
        values: ["Yes", "No"],
      },
      { id: "nonsmoker", label: "Nonsmoker", values: ["Yes", "No"] },
      {
        id: "opioids",
        label: "Postoperative opioids expected",
        values: ["Yes", "No"],
      },
    ],
    sources: ["ponv5", "mm7-ch17", "barash9-ch23"],
    calculate: (v) => {
      const r = apfel(
        ["female", "history", "nonsmoker", "opioids"].map((k) =>
          v[k] === "Yes" ? true : v[k] === "No" ? false : null,
        ),
      );
      if (!r) throw Error("Answer every factor.");
      return [
        { label: "Factors present", value: `${r.count} of 4` },
        {
          label: "PONV risk",
          value: `${r.risk} (${r.category.toLowerCase()})`,
        },
        { label: "Prophylaxis", value: r.prophylaxis },
      ];
    },
  },
  {
    id: "dasi",
    kind: "clinical",
    title: "Functional capacity (DASI)",
    scope:
      'Adults before noncardiac surgery, when cardiac risk is elevated and functional capacity matters. Ask each question as "Can you …"; every question must be answered.',
    formula:
      "DASI = sum of the weights of the activities the patient can do (0–58.2). Above 34: lower risk of cardiac complications (METS study). METs band from the activities: stairs or a hill, running a short distance, heavy housework or moderate recreation ≈ 4 METs; strenuous sports > 10 METs.",
    fields: [],
    choices: DASI_ITEMS.map((it, i) => ({
      id: `q${i + 1}`,
      label: `${i + 1}. ${it.q} (${it.w})`,
      values: ["Yes", "No"],
    })),
    sources: ["millers-basics8-ch13", "barash9-ch23-mets"],
    calculate: (v) => {
      const r = dasi(
        DASI_ITEMS.map((_, i) =>
          v[`q${i + 1}`] === "Yes"
            ? true
            : v[`q${i + 1}`] === "No"
              ? false
              : null,
        ),
      );
      if (!r) throw Error("Answer every question.");
      return [
        { label: "DASI score", value: `${r.score} of 58.2` },
        {
          label: "Against the METS threshold of 34",
          value: r.above34
            ? "Above 34: lower risk of cardiac complications"
            : "34 or below: not reassuring; continue the cardiac risk assessment",
          short: r.above34 ? "Above 34: lower risk" : "34 or below: not reassuring",
        },
        { label: "Activity level", value: r.mets },
      ];
    },
  },
  {
    id: "ariscat",
    kind: "clinical",
    title: "Postoperative pulmonary complications (ARISCAT)",
    scope:
      "Adults having surgery. Predicts any postoperative pulmonary complication (respiratory failure, infection, effusion, atelectasis, pneumothorax, bronchospasm or aspiration pneumonitis) in hospital. Derived in 2,464 patients in Catalonia; in a later series of 501 laparotomies it did not separate low from high risk (AUC 0.567). For respiratory failure alone, use PERISCOPE.",
    formula:
      "Points: age ≤50 0, 51–80 3, >80 16; SpO₂ ≥96% 0, 91–95% 8, ≤90% 24; respiratory infection in the last month 17; hemoglobin < 10 g/dL 11; incision peripheral 0, upper abdominal 15, intrathoracic 24; duration < 2 h 0, 2–3 h 16, > 3 h 23; emergency 8. Low < 26, intermediate 26–44, high ≥ 45.",
    fields: [],
    choices: [
      { id: "age", label: "Age", values: Object.keys(ARISCAT_POINTS.age) },
      {
        id: "spo2",
        label: "Preoperative SpO₂ (room air)",
        values: Object.keys(ARISCAT_POINTS.spo2),
      },
      {
        id: "infection",
        label: "Respiratory infection in the last month",
        values: ["Yes", "No"],
      },
      {
        id: "anemia",
        label: "Preoperative hemoglobin below 10 g/dL",
        values: ["Yes", "No"],
      },
      {
        id: "incision",
        label: "Surgical incision",
        values: Object.keys(ARISCAT_POINTS.incision),
      },
      {
        id: "duration",
        label: "Expected duration of surgery",
        values: Object.keys(ARISCAT_POINTS.duration),
      },
      { id: "emergency", label: "Emergency procedure", values: ["Yes", "No"] },
    ],
    sources: ["canet-ariscat", "gupta-2020-ppc", "chikkala-2025-ariscat"],
    calculate: (v) => {
      const r = ariscat({
        age: v.age,
        spo2: v.spo2,
        infection: v.infection,
        anemia: v.anemia,
        incision: v.incision,
        duration: v.duration,
        emergency: v.emergency,
      });
      if (!r) throw Error("Answer every factor.");
      return [
        { label: "Points", value: `${r.points}` },
        { label: "Risk band", value: r.level },
      ];
    },
  },
  {
    id: "periscope",
    kind: "clinical",
    title: "Postoperative respiratory failure (PERISCOPE)",
    scope:
      "Adults having surgery. Predicts new hypoxemia within 5 postoperative days (PaO₂ < 60 mm Hg on room air, PaO₂/FiO₂ < 300, or SpO₂ < 90% needing oxygen). Useful when counselling about the risk and possible ICU care.",
    formula:
      "Points: SpO₂ ≥96% 0, 91–95% 7, ≤90% 10; at least one respiratory symptom 10; heart failure none 0, NYHA I 3, NYHA ≥II 8; chronic liver disease 7; emergency 12; incision peripheral 0, closed intrathoracic or upper abdominal 3, open upper abdominal 7, open intrathoracic 12; duration ≤2 h 0, >2–3 h 5, >3 h 10. Low < 12 (1.1%), intermediate 12–22 (4.6%), high ≥ 23 (18.8%).",
    fields: [],
    choices: [
      {
        id: "spo2",
        label: "Preoperative SpO₂",
        values: Object.keys(PERISCOPE_POINTS.spo2),
      },
      {
        id: "symptoms",
        label: "Respiratory symptoms (at least one)",
        values: ["Yes", "No"],
      },
      {
        id: "chf",
        label: "History of heart failure",
        values: Object.keys(PERISCOPE_POINTS.chf),
      },
      { id: "liver", label: "Chronic liver disease", values: ["Yes", "No"] },
      { id: "emergency", label: "Emergency procedure", values: ["Yes", "No"] },
      {
        id: "incision",
        label: "Surgical incision",
        values: Object.keys(PERISCOPE_POINTS.incision),
      },
      {
        id: "duration",
        label: "Duration of surgery",
        values: Object.keys(PERISCOPE_POINTS.duration),
      },
    ],
    sources: ["millers-basics8-ch13"],
    calculate: (v) => {
      const r = periscope({
        spo2: v.spo2,
        symptoms: v.symptoms,
        chf: v.chf,
        liver: v.liver,
        emergency: v.emergency,
        incision: v.incision,
        duration: v.duration,
      });
      if (!r) throw Error("Answer every factor.");
      return [
        { label: "Points", value: `${r.points}` },
        {
          label: "Risk",
          value: `${r.level}: respiratory failure in ${r.incidence}`,
          short: `${r.level}: ${r.incidence}`,
        },
      ];
    },
  },
  {
    id: "block-by-surgery",
    kind: "clinical",
    title: "Block selection by surgery",
    scope:
      "Candidate regional blocks for common operations, each with the reason from its source. A starting list to discuss with the surgeon and your attending; open each block's page for technique, volume and cautions.",
    formula:
      "Lookup: operation → blocks whose indications (on their pages) cover it. Sources: M&M 7e ch 46; Di Pietro et al. 2025 (PENG); D'Souza et al. 2021 (iPACK).",
    fields: [],
    choices: [
      {
        id: "surgery",
        label: "Operation",
        values: Object.keys(blockSelection),
      },
    ],
    sources: ["mm7-ch46", "dipietro-2025-peng", "dsouza-2021-ipack"],
    calculate: (v) =>
      blockSelection[v.surgery].map((o) => ({
        label: blocks.find((b) => b.id === o.blockId)!.title,
        value: o.why,
      })),
  },
  {
    id: "adult-ett",
    kind: "clinical",
    title: "Adult tracheal tube size and depth",
    scope:
      "Typical adults; children use the pediatric sizing screen. A starting point to confirm by auscultation, capnography and, when unsure, imaging or bronchoscopy. Smaller tubes may suit short cases with little chance of postoperative ventilation (less sore throat and hoarseness); larger ones help if bronchoscopy or pulmonary toilet is planned.",
    formula:
      "Advance the cuff at least 2 cm past the glottis for a mid-tracheal position: about 21 cm (women) or 23 cm (men) at the teeth. Size: women 7–7.5 mm ID, men 7.5–8 mm ID (Barash 9e); M&M 7e Table 19–5 gives women 7.0–7.5 and men 7.5–9.0 mm, cut length 24 cm.",
    fields: [],
    choices: [{ id: "sex", label: "Patient", values: ["Female", "Male"] }],
    sources: ["barash9-ch28", "mm7-ch19"],
    calculate: (v) => {
      const male = v.sex === "Male";
      return [
        {
          label: "Depth at the teeth",
          value: male ? "About 23 cm" : "About 21 cm",
        },
        {
          label: "Internal diameter",
          value: male
            ? "7.5–8 mm (Barash 9e); 7.5–9.0 mm (M&M 7e)"
            : "7–7.5 mm (Barash 9e); 7.0–7.5 mm (M&M 7e)",
          short: male ? "7.5–8 mm; up to 9 mm (M&M 7e)" : "7–7.5 mm",
        },
        { label: "Cuff", value: "At least 2 cm past the vocal cords" },
        { label: "Cut length", value: "24 cm (M&M 7e)" },
      ];
    },
  },
  {
    id: "qtc",
    kind: "clinical",
    title: "QTc (rate-corrected QT)",
    scope:
      "Adults in sinus rhythm with QRS ≤ 120 ms, where the formulae were compared. Bazett, the most used, overcorrects at faster rates; Fridericia and Framingham corrected best. Measure QT in the lead with the longest interval and compare like with like over time.",
    formula:
      "RR (s) = 60 ÷ HR. Bazett QT ÷ √RR; Fridericia QT ÷ ∛RR; Framingham QT + 0.154 (1 − RR); Hodges QT + 0.00175 (HR − 60); Rautaharju QT − 0.185 (RR − 1) + 0.006 for men (all in seconds, shown in ms). Compared with the clinical standards of 450 ms (men) and 470 ms (women).",
    fields: [
      field("qt", "Measured QT", "ms", 100, 1000),
      field("hr", "Heart rate", "bpm", 20, 250),
    ],
    choices: [{ id: "sex", label: "Sex", values: ["Male", "Female"] }],
    sources: ["vandenberk-2016-qtc"],
    calculate: (v) => {
      const r = qtc(n(v, "qt"), n(v, "hr"), v.sex as Sex);
      // B37: judged on the figure as shown, so 0.3 ms does not read as a QTc of 0 ms.
      const show = (x: number) =>
        Math.round(x) <= 0
          ? "Not given by this formula at this rate"
          : `${Math.round(x)} ms (${Math.round(x) > r.limit ? "above" : "at or below"} ${r.limit})`;
      return [
        { label: "Fridericia", value: show(r.fridericia) },
        { label: "Framingham", value: show(r.framingham) },
        { label: "Bazett", value: show(r.bazett) },
        { label: "Hodges", value: show(r.hodges) },
        { label: "Rautaharju", value: show(r.rautaharju) },
        { label: "RR interval", value: `${Math.round(r.rrMs)} ms` },
      ];
    },
  },
  {
    id: "fresh-gas",
    kind: "clinical",
    title: "Fresh gas flow and carbon footprint",
    scope:
      "Greenhouse emission of an inhaled agent at a fresh gas flow, as the distance a typical car would drive. Figures are for 1 MAC (nitrous oxide 0.6 MAC) and scale with flow and time. The most effective steps are avoiding desflurane and nitrous oxide, low-flow or closed-circuit anesthesia, and regional or TIVA techniques where suitable.",
    formula:
      "Miles = Table 49.2 miles per hour at the flow × hours (linear between 0.5, 1, 2 and 5 L/min; in proportion to flow outside them and for sevoflurane below 1 L/min, where the table prints none). kg CO₂e = miles × 0.4 (400 g CO₂ per mile). Low flow < 1 L/min; minimal flow < 0.5 L/min. Maintenance O₂ flow (Box 49.1) = 5 mL/kg/min + 100 mL/min for leaks, + 200 mL/min if the analyzer's sample gas is not returned.",
    fields: [
      field("fgf", "Fresh gas flow", "L/min", 0.05, 20),
      field("hours", "Duration", "h", 0.05, 48),
      {
        ...field(
          "weight",
          "Weight, for maintenance O₂ flow (optional)",
          "kg",
          1,
          300,
        ),
        optional: true,
      },
    ],
    choices: [
      {
        id: "agent",
        label: "Agent",
        values: Object.keys(AGENT_TABLE),
      },
    ],
    sources: ["millers-basics8-ch49"],
    calculate: (v) => {
      const agent = v.agent as Agent;
      const fgf = n(v, "fgf");
      const hours = n(v, "hours");
      const r = footprint(agent, fgf, hours);
      const sevo1 = footprint("Sevoflurane", 1, hours);
      const round = (x: number) =>
        x >= 10 ? Math.round(x) : Math.round(x * 10) / 10;
      const out = [
        { label: "Driving equivalent", value: `${round(r.miles)} miles` },
        { label: "CO₂ equivalent", value: `${round(r.kgCo2e)} kg` },
        { label: "Flow", value: r.band },
        {
          label: "Same time, sevoflurane at 1 L/min",
          value: `${round(sevo1.miles)} miles (${round(sevo1.kgCo2e)} kg CO₂e)`,
        },
        {
          label: `${agent}`,
          value: `GWP100 ${AGENT_TABLE[agent].gwp100}; atmospheric lifetime ${AGENT_TABLE[agent].lifetime}; figures at ${AGENT_TABLE[agent].mac}`,
        },
      ];
      if ((v.weight ?? "").trim()) {
        const o2 = maintenanceO2(n(v, "weight"));
        out.push({
          label: "Starting maintenance O₂ flow",
          value: `${o2.returned} mL/min (${o2.notReturned} if sample gas is not returned); then lower in 50 mL/min steps until FiO₂ starts to fall`,
        });
      }
      return out;
    },
  },
  {
    id: "aldrete",
    kind: "clinical",
    title: "PACU discharge: modified Aldrete score",
    scope:
      "Recovery from anesthesia before leaving the PACU for the ward or phase II recovery. Both textbooks say a score supports, and does not replace, the anesthesiologist's own assessment; a physician stays responsible for discharge. The PACU page in Library lists the other criteria (observation after the last opioid, oxygen off, block regression).",
    formula:
      "Five items, 0–2 points each, total out of 10; 9 or more meets the discharge score (Miller's Basics 8e Table 39.1, from Aldrete 1995; Barash 9e Table 54-2). Circulation uses the percent bands Aldrete published (within 20%, 20–49%, 50% or more from the preanesthetic blood pressure); Barash prints the same bands as ±20, ±20–50 and ±50 mm Hg.",
    fields: [],
    choices: scoreChoices(ALDRETE_ITEMS),
    sources: ["millers-basics8-ch39", "barash9-ch54"],
    calculate: (v) => scoreRows(ALDRETE_ITEMS, v),
  },
  {
    id: "pads",
    kind: "clinical",
    title: "Home readiness: Postanesthesia Discharge Scoring System (PADS)",
    scope:
      "Release home after outpatient surgery, to a responsible adult. Voiding and drinking are not routine requirements, and there is no mandatory minimum stay (ASA 2013 guidelines, as summarized in Miller's Basics 8e Box 39.12); after spinal anesthesia, check block regression too.",
    formula:
      "Five items, total out of 10 (pain scores 2 or 1); 9 or more meets the discharge score (Miller's Basics 8e Table 39.2, from Marshall and Chung 1999; Barash 9e Table 54-2).",
    fields: [],
    choices: scoreChoices(PADS_ITEMS),
    sources: ["millers-basics8-ch39", "barash9-ch54"],
    calculate: (v) => scoreRows(PADS_ITEMS, v),
  },
  {
    id: "fire-risk",
    kind: "clinical",
    title: "Operating room fire risk",
    scope:
      "Fire-risk questions for the time out, and the oxygen a blended open source delivers. Most OR fires happen under sedation or regional anesthesia, with oxygen by nasal cannula or face mask and cautery near the head, neck or upper chest; electrosurgery was the ignition source in 90% of closed claims. The OR fire response card is on the OR tab.",
    formula:
      "Score (Barash 9e Table 5-5): 1 point each for a procedure above the xiphoid, an alcohol-based prep, an open oxidizer source and an ignition source; 3 or more is high risk. Delivered oxygen % = (O₂ flow + 0.21 × air flow) ÷ total flow × 100 (Table 5-6 prints the same figures to the whole percent, within 1: 7 air to 1 O₂ about 30%). Keep oxygen at the field at 30% or less where there is a fire risk.",
    fields: [
      {
        ...field("o2", "Open source: oxygen flow (optional)", "L/min", 0, 15, true),
        optional: true,
      },
      {
        ...field("air", "Open source: air flow (optional)", "L/min", 0, 15, true),
        optional: true,
      },
    ],
    choices: FIRE_QUESTIONS.map((q) => ({
      id: q.id,
      label: q.label,
      values: ["Yes", "No"],
    })),
    sources: ["barash9-ch5"],
    calculate: (v) => {
      const r = fireRisk(v);
      if (!r) throw Error("Answer all four questions.");
      const out = [
        { label: "Score", value: `${r.score} of 4` },
        {
          label: "Fire risk",
          value: r.high ? "High (3 or more)" : "Lower (under 3)",
        },
      ];
      const has = (id: string) => (v[id] ?? "").trim() !== "";
      if (has("o2") || has("air")) {
        const o2 = has("o2") ? n(v, "o2") : 0;
        const air = has("air") ? n(v, "air") : 0;
        // B31: no flow at all (a 0 typed on its own) keeps the score and asks for a flow.
        const pct = o2 + air > 0 ? blendedOxygen(o2, air) : null;
        out.push({
          label: "Delivered oxygen",
          value:
            pct === null
              ? "Enter a flow above 0 L/min"
              : `${apartFrom(pct, 30, 1)}%${pct - 30 > 1e-9 ? ": above 30%" : ""}`,
        });
      }
      firePrevention(v, r.high).forEach((step, i) =>
        out.push({ label: `Prevention ${i + 1}`, value: step }),
      );
      return out;
    },
  },
  {
    id: "airway-assessment",
    kind: "clinical",
    title: "Airway assessment before induction",
    scope:
      "The bedside airway examination Barash 9e ch 28 tabulates: a simplified difficult-intubation score, Langeron's difficult mask ventilation factors, and the findings that make videolaryngoscopy harder. Single bedside tests have modest power (pooled sensitivity 22% for mouth opening to 67% for the upper lip bite test; specificity 80–94%); combinations do better, and some difficulty shows only after induction. The Plans A–D page in Library is the plan to make with the result.",
    formula:
      "Difficult intubation (Table 28-7): 1 point each for upper front teeth present, a history of difficult intubation, Mallampati above I, Mallampati IV and mouth opening under 4 cm (Mallampati IV scores 2). Incidence: 0 points 0, 1 point 2%, 2 points 4%, 3 points 8%, 4 or 5 points 17%. Difficult mask ventilation (Table 28-8B, Langeron): beard, BMI over 26 kg/m², no teeth, age over 55, snoring; 2 or more means a high likelihood. Videolaryngoscopy is harder with neck scarring, radiation, mass or thickness, thyromental distance under 6 cm, limited neck movement or a small mouth opening (no score).",
    fields: [],
    choices: [
      { id: "mallampati", label: "Mallampati class", values: [...MALLAMPATI] },
      ...AIRWAY_QUESTIONS.map((q) => ({
        id: q.id,
        label: q.label,
        values: ["Yes", "No"],
      })),
    ],
    sources: ["barash9-ch28"],
    calculate: (v) => {
      const r = airwayAssessment(v);
      if (!r) throw Error("Answer every question.");
      const list = (xs: string[]) => (xs.length ? xs.join("; ") : "none");
      return [
        {
          label: "Difficult intubation score",
          value: `${r.intubationScore} of 5 (${list(r.intubationFactors)})`,
        },
        {
          label: "Difficult intubation at that score",
          value: `${r.intubationIncidence} in the derivation study`,
        },
        {
          label: "Difficult mask ventilation factors",
          value: `${r.maskScore} of 5 (${list(r.maskFactors)})`,
        },
        {
          label: "Difficult mask ventilation",
          value: r.maskHigh
            ? "High likelihood (2 or more factors)"
            : "Under 2 factors",
          short: r.maskHigh ? "High likelihood" : "Under 2 factors",
        },
        {
          label: "Findings that make videolaryngoscopy harder",
          value: list(r.videoFactors),
        },
      ];
    },
  },
  {
    id: "gastric-antrum",
    kind: "arithmetic",
    title: "Gastric antrum cross-sectional area",
    scope:
      "Antral area from two diameters measured serosa to serosa in the right lateral decubitus position. Miller's Basics gives the 1.5 mL/kg volume threshold but converts area to volume with age-stratified models it does not print, so this tool reports the area only; judge the grade (empty, clear fluid, solid) from the image.",
    formula:
      "Cross-sectional area (cm²) = anteroposterior diameter × craniocaudal diameter × π / 4 (area of an ellipse; Miller's Basics 8e ch 21).",
    fields: [
      field("ap", "Anteroposterior diameter", "cm", 0.1, 20),
      field("cc", "Craniocaudal diameter", "cm", 0.1, 20),
    ],
    sources: ["millers-basics8-ch21"],
    calculate: (v) => [
      {
        label: "Antral cross-sectional area",
        value: fmt((n(v, "ap") * n(v, "cc") * Math.PI) / 4, "cm²"),
      },
    ],
  },
  {
    id: "block-compare",
    kind: "clinical",
    title: "Compare and combine blocks",
    scope:
      "What each limb or trunk block covers and what it often spares, as Morgan & Mikhail 7e ch 46 and Barash 9e ch 36 describe them; real spread depends on approach, volume and anatomy. A gap counts as closed only when a source says the other block reaches it. No dose or volume is suggested.",
    formula:
      "Covered together = every region either block covers. A gap one block spares is closed when the other block is named in the source as reaching it; otherwise it stays open.",
    fields: [],
    choices: [
      { id: "a", label: "First block", values: BLOCK_NAMES },
      {
        id: "b",
        label: "Second block",
        values: ["None", ...BLOCK_NAMES],
        initial: "None",
      },
      {
        id: "c",
        label: "Third block",
        values: ["None", ...BLOCK_NAMES],
        initial: "None",
      },
    ],
    sources: ["mm7-ch46", "barash9-ch36"],
    calculate: (v) => {
      const ids = [v.a, v.b, v.c]
        .filter((x) => x && x !== "None")
        .map((name) => blockCoverage.find((c) => c.name === name)!.blockId);
      const r = compareBlocks([...new Set(ids)]);
      const rows = [
        { label: "Covered together", value: r.together.join(", ") },
        ...r.closed.map((c) => ({
          label: `${c.gap.label}: spared by ${c.sparedBy}`,
          value: `Reached by ${c.coveredBy}. ${c.gap.source}.`,
        })),
        ...r.open.map((o) => ({
          label: `${o.gap.label}: spared by ${o.sparedBy.join(" and ")}`,
          value: `Not reached by the other choices. ${o.gap.source}.`,
        })),
        ...[...new Set(ids)].map((id) => {
          const c = coverageFor(id)!;
          return { label: `${c.name} block`, value: c.note };
        }),
      ];
      return rows;
    },
  },
  {
    id: "teg-liver",
    kind: "clinical",
    title: "TEG-guided therapy in liver transplantation",
    scope:
      "Classic native-blood TEG during adult liver transplantation only, as published in Jaffe 6e Table 7.12-3. Thresholds differ by device and activator (kaolin or rapid TEG, ROTEM EXTEM, INTEM, FIBTEM): do not apply these numbers to other tests or operations. The table also lists protamine 50 mg for a severe heparin effect and heparin 1000–2000 U for a hypercoagulable state, judged by comparing native, protamine-treated and ε-aminocaproic acid-treated samples, which this tool does not read. Not a transfusion order.",
    formula:
      "R > 15 min → FFP 2 U. MA < 40 mm → platelets 10 U. α < 40° with a normal MA (50 mm or more) → cryoprecipitate 6–12 U. F (whole blood clot lysis time) < 60 min → ε-aminocaproic acid 1 g. Normal values (Figure 7.12-9): R 6–8 min; R + K 10–12 min; α > 50°; MA 50–70 mm; A60/MA > 85%; F > 300 min.",
    fields: [
      field("r", "R (reaction time)", "min", 0, 120, true),
      field("ma", "MA (maximum amplitude)", "mm", 0, 100, true),
      field("alpha", "α (clot formation rate)", "°", 0, 90, true),
      field("f", "F (whole blood clot lysis time)", "min", 0, 600, true),
    ],
    sources: ["jaffe6-7.12"],
    calculate: (v) => {
      const r = tegLiverTransplant({
        rMin: n(v, "r"),
        maMm: n(v, "ma"),
        alphaDeg: n(v, "alpha"),
        lysisMin: n(v, "f"),
      });
      if (!r.length)
        return [
          {
            label: "Table 7.12-3",
            value: `No replacement threshold crossed. Normal values: ${TEG_NORMALS}.`,
          },
        ];
      return r.map((x) => ({
        label: x.finding,
        value: `Table 7.12-3 lists: ${x.tableSays}`,
      }));
    },
  },
  {
    id: "mtp-tally",
    kind: "clinical",
    title: "Massive transfusion tally",
    scope:
      "Adults receiving blood products for major hemorrhage: running plasma to red cell ratio, the ≥ 10-unit mark and the transfusion rate against the citrate threshold. Use with your institution's massive transfusion protocol; once coagulation or viscoelastic results are back, they guide the products.",
    formula:
      "Plasma : RBC = plasma units : red cell units (shown as 1 : RBC per plasma). Rate = (red cells + plasma) ÷ (hours × 12) units per 5 min. Reference points: the ABC trauma guideline's plasma:RBC of at least 1:2 (Barash 9e); citrate hypocalcemia becomes likely above 1 unit per 5 min in normal patients (M&M 7e), and occurs in 70–97% of massive transfusions (Barash 9e).",
    fields: [
      field("rbc", "Red cell units given", "units", 0, 500, true),
      field("plasma", "Plasma units given", "units", 0, 500, true),
      {
        ...field(
          "hours",
          "Hours since the first unit (optional)",
          "h",
          0.05,
          72,
        ),
        optional: true,
      },
    ],
    sources: ["barash9-ch17", "mm7-ch51"],
    calculate: (v) => {
      const hasHours = (v.hours ?? "").trim() !== "";
      const r = transfusionTally({
        rbc: n(v, "rbc"),
        plasma: n(v, "plasma"),
        hours: hasHours ? n(v, "hours") : undefined,
      });
      const out = [
        {
          label: "Plasma : RBC",
          value:
            r.plasmaPerRbc === undefined
              ? "No red cells yet"
              : `${ratioLabel(r.plasmaPerRbc)} (${r.ratioMet ? "at or above" : "below"} 1 : 2)`,
        },
        {
          label: "Red cells",
          value: r.tenUnits
            ? "10 units or more: massive transfusion by the historical definition"
            : "Fewer than 10 units",
        },
      ];
      if (r.per5min !== undefined)
        out.push({
          label: "Rate",
          value: `${Number(apartFrom(r.per5min, 1, 2))} units per 5 min (${
            r.fastCitrate ? "above" : "at or below"
          } 1 per 5 min)`,
        });
      out.push({
        label: "Targets to check",
        value:
          "Ionized calcium; fibrinogen at least 150 mg/dL while bleeding (cryoprecipitate ≥ 150 mg per unit); temperature: warm every product",
      });
      return out;
    },
  },
  {
    id: "opioid-convert",
    kind: "clinical",
    title: "Opioid conversion",
    scope:
      "Equianalgesic estimate from one opioid and route to another, for adults on a stable regimen. Ranges are kept where the table gives a range. Methadone and buprenorphine are not converted (variable ratio; partial agonist), and the fentanyl patch is a starting drug only. Titrate to effect and watch for sedation and respiratory depression.",
    formula:
      "Oral morphine equivalent (OME) = dose × factor; new dose = OME ÷ the new drug's factor; given dose = new dose × (1 − reduction). Factors are 30 mg oral morphine ÷ the Barash Table 55-12 dose (10 mg IV morphine = 30 mg oral); tramadol 0.2, tapentadol 0.4 and fentanyl patch 2.4 per mcg/h (MME per day) from the CDC 2022 table. Barash 9e: give less than 50% of the calculated dose because cross-tolerance is incomplete.",
    fields: [
      {
        ...field(
          "dose",
          "Current daily total (patch: its rate)",
          "mg, mcg or mcg/h",
          0.001,
          100000,
        ),
        unitFrom: (v) => opioidByName(v.from)?.unit,
      },
      field(
        "reduction",
        "Reduction for incomplete cross-tolerance",
        "%",
        0,
        99,
        true,
      ),
    ],
    choices: [
      {
        id: "from",
        label: "Current opioid",
        values: OPIOIDS.map((o) => o.name),
      },
      {
        id: "to",
        label: "New opioid",
        values: OPIOIDS.filter((o) => o.target).map((o) => o.name),
      },
    ],
    sources: ["barash9-ch55", "cdc-opioid-2022"],
    calculate: (v) => {
      const from = opioidByName(v.from)!;
      const to = opioidByName(v.to)!;
      const r = convertOpioid(from, to, n(v, "dose"), n(v, "reduction"));
      const per = from.unit === "mcg/h" ? " per day" : "";
      return [
        {
          label: "Oral morphine equivalent",
          value: formatRange(r.ome, `mg${per}`),
        },
        {
          label: "IV morphine equivalent",
          value: formatRange(r.ivMorphine, `mg${per}`),
        },
        {
          label: `${to.name}, calculated equianalgesic`,
          value: formatRange(r.equianalgesic, `${to.unit}${per}`),
        },
        {
          label: `${to.name} after ${n(v, "reduction")}% reduction`,
          value: formatRange(r.reduced, `${to.unit}${per}`),
        },
        {
          label: "Reference",
          value:
            "Barash 9e: less than 50% of the calculated dose when rotating. Divide a daily total into doses by the new drug's interval.",
        },
      ];
    },
  },
  {
    id: "crcl",
    kind: "clinical",
    title: "Creatinine clearance (Cockcroft-Gault)",
    scope:
      "Adults with stable creatinine. M&M 7e uses lean body weight; the weight you enter is the basis shown in the result. Creatinine needs 48–72 h to settle after a change in kidney function, and the estimate overstates GFR as kidney disease advances.",
    formula:
      "CrCl (mL/min) = (140 − age) × lean body weight (kg) / (72 × plasma creatinine, mg/dL); × 0.85 for women.",
    fields: [
      field("age", "Age", "years", 18, 110),
      field("weight", "Lean body weight (see Adult body size)", "kg", 20, 200),
      field("cr", "Plasma creatinine", "mg/dL", 0.1, 20),
    ],
    choices: [
      { id: "sex", label: "Sex coefficient", values: ["male", "female"] },
    ],
    sources: ["mm7-ch31"],
    calculate: (v) => [
      {
        label: "Creatinine clearance",
        value: fmt(
          cockcroftGault(
            n(v, "age"),
            n(v, "weight"),
            n(v, "cr"),
            v.sex === "female",
          ),
          "mL/min",
        ),
      },
      {
        label: "Weight basis",
        value: `lean body weight ${fmt(n(v, "weight"), "kg")}`,
      },
    ],
  },
  {
    id: "peds-fluids",
    kind: "clinical",
    title: "Maintenance and fasting deficit",
    scope:
      "Any weight, including children. The deficit is the textbook estimate (maintenance × hours fasted); M&M 7e ch 51 notes the real deficit is smaller, and patients allowed clear fluids until 2 h before have little. No replacement schedule is set.",
    formula:
      "Maintenance (mL/h) = 4 per kg for the first 10 kg + 2 per kg for the next 10 kg + 1 per kg above 20 kg. Deficit = maintenance × hours fasted.",
    fields: [
      field("weight", "Measured weight", "kg", 0.3, 300),
      field("hours", "Hours fasted", "h", 0, 48, true),
    ],
    sources: ["mm7-ch51"],
    calculate: (v) => [
      {
        label: "Maintenance",
        value: fmt(maintenanceAnyWeight(n(v, "weight")), "mL/h"),
      },
      {
        label: "Estimated fasting deficit",
        value: fmt(fastingDeficit(n(v, "weight"), n(v, "hours")), "mL"),
      },
    ],
  },
  {
    id: "block-plan",
    kind: "clinical",
    title: "Nerve block volume planner",
    scope:
      "Adds two local anesthetics as fractions of each one's maximum (the lower of mg/kg and the mg cap, as in Local anesthetic maximum). Mixtures are additive: half of one maximum plus half of another is a full maximum (M&M 7e ch 16). Enter 0 mL for the second agent if there is only one.",
    formula:
      "Fraction = mg given / that agent's maximum; total = sum of fractions. mg = percent × 10 × mL.",
    fields: [
      field("weight", "Measured weight", "kg", 1, 300),
      field("pa", "First agent concentration", "% w/v", 0.01, 10),
      field("ma", "First agent volume", "mL", 0, 500, true),
      {
        ...field("pb", "Second agent concentration", "% w/v", 0.01, 10),
        notNeeded: noSecondAgent,
      },
      field("mb", "Second agent volume", "mL", 0, 500, true),
    ],
    choices: [
      { id: "a", label: "First agent", values: Object.keys(localProducts) },
      {
        id: "b",
        label: "Second agent",
        values: Object.keys(localProducts),
        notNeeded: noSecondAgent,
      },
    ],
    sources: ["mm7-ch16", "barash9-ch22"],
    calculate: (v) => {
      const r = blockPlan(
        n(v, "weight"),
        { product: v.a as LocalProduct, percent: n(v, "pa"), ml: n(v, "ma") },
        { product: v.b as LocalProduct, percent: n(v, "pb"), ml: n(v, "mb") },
      );
      // S-400: the total comes first, and over 100% it says so. Judged on the figure as shown, so arithmetic noise in
      // a full maximum (100.00000000000001) is not read as over.
      const total = fmt(r.total * 100, "%");
      const over = parseFloat(total) > 100;
      return [
        {
          label: "Total, as a share of the maximum",
          value: over ? `${total}: over maximum` : total,
          ...(over ? { over } : {}),
        },
        ...r.parts.map((p) => ({
          label: p.product,
          value: `${fmt(p.mg, "mg")} of ${fmt(p.maxMg, "mg")} (${fmt(p.fraction * 100, "%")})`,
        })),
      ];
    },
  },
];
/** H-28c: a choice the user has not touched takes its `initial` value. */
export function withInitialChoices(
  tool: ToolDefinition,
  values: Record<string, string>,
): Record<string, string> {
  const out = { ...values };
  for (const c of tool.choices ?? [])
    if (out[c.id] === undefined && c.initial !== undefined)
      out[c.id] = c.initial;
  return out;
}

export function calculateTool(
  tool: ToolDefinition,
  values: Record<string, string>,
  confirmed: boolean,
) {
  for (const f of tool.fields)
    if (!f.notNeeded?.(values) && (!f.optional || (values[f.id] ?? "").trim()))
      read(values, f);
  values = withInitialChoices(tool, values);
  for (const c of tool.choices ?? [])
    if (!c.notNeeded?.(values) && !c.values.includes(values[c.id]))
      throw Error(`Select ${c.label.toLowerCase()}.`);
  if (tool.confirm && !confirmed)
    throw Error("Confirm applicability before displaying the label ceiling.");
  const results = tool.calculate(values);
  if (results.some((r) => /NaN|Infinity/.test(r.value)))
    throw Error("Calculation outside supported numeric range.");
  return results;
}

// J-K26: shared by the Aldrete and PADS tools.
function scoreChoices(items: readonly ScoreItem[]) {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    values: item.options.map((o) => o.text),
  }));
}

function scoreRows(items: readonly ScoreItem[], v: Record<string, string>) {
  const r = scoreItems(items, v);
  if (!r) throw Error("Answer all five items.");
  const rows = [
    { label: "Score", value: `${r.score} of 10` },
    {
      label: "Discharge score",
      value:
        r.score >= DISCHARGE_SCORE
          ? `Met (${DISCHARGE_SCORE} or more)`
          : `Not met (under ${DISCHARGE_SCORE})`,
    },
  ];
  if (r.low.length)
    rows.push({ label: "Under 2 points", value: r.low.join(", ") });
  return rows;
}
