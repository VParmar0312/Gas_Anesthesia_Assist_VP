/**
 * V-D52d and V-D52e (D-52): the adopted textbook views shown beside the v1 Calculators tabs (TESTFLIGHT-REVIEW items
 * 120 and 119: Local, MAC, Drip, Fluids, Blood).
 * The v1 numbers stay as they were (D-12); each view says what the textbooks and the literature support, with sources.
 * Read 16 Dec 2026: M&M 7e ch 14 (norepinephrine), ch 15 (nitroglycerin), ch 51 (fluids, blood), Barash 9e ch 17
 * (allowable blood loss) and the PubMed abstracts named in each
 * source entry. Summaries are in original words. No question is put to the user on screen (D-52).
 */
import {
  localMaximum,
  localProducts,
  type LocalProduct,
} from "../utils/localAnesthetic";

export type CalcView = { title: string; body: string; sources: string[] };

const LOCAL_SOURCES = ["mm7-ch16", "barash9-ch22", "lit-bailey2025"];

/** v1 agent name and epinephrine choice → the products of the 2.0 calculator (G-12) that hold its textbook limits. */
function productsFor(name: string, useEpi: boolean): LocalProduct[] {
  const epi = useEpi ? " with epinephrine" : ", plain";
  switch (name) {
    case "Lidocaine":
    case "Bupivacaine":
    case "Mepivacaine":
    case "Chloroprocaine":
      return [`${name}${epi}` as LocalProduct];
    case "Ropivacaine":
      return [
        "Ropivacaine, infiltration or epidural",
        "Ropivacaine, peripheral nerve block",
      ];
    default:
      // Tetracaine and prilocaine are not in the 2.0 calculator's tables; no adopted view is shown for them.
      return [];
  }
}

const fmt = (mg: number) => String(Math.round(mg));

/**
 * The textbook maximum for a v1 Local tab choice: the lower of the M&M 7e Table 16–3 mg/kg limit and the Barash 9e
 * Table 22–9 mg cap, the same figure the 2.0 local anesthetic tool gives. Null for agents those tables do not cover.
 */
export function localAdoptedV1(
  name: string,
  useEpi: boolean,
  weightKg: number,
): CalcView | null {
  const products = productsFor(name, useEpi);
  if (products.length === 0 || !(weightKg > 0)) return null;
  const parts = products.map((p) => {
    const m = localMaximum(weightKg, p, 1);
    const per = p.startsWith("Ropivacaine")
      ? p.endsWith("nerve block")
        ? " for a peripheral nerve block"
        : " for infiltration or epidural"
      : "";
    const by = m.limitedBy === "mg/kg" ? "the mg/kg limit" : "the mg cap";
    return `${fmt(m.lowerMg)} mg${per} (${localProducts[p].mgPerKg} mg/kg, cap ${m.capMg} mg; set by ${by})`;
  });
  return {
    title: "Textbook maximum",
    body:
      `At ${weightKg} kg: ${parts.join("; ")}. This is the lower of the mg/kg limit (Morgan & Mikhail 7e Table 16–3) ` +
      "and the maximum single dose (Barash 9e Table 22–9). Both books say such limits depend on the patient, the site " +
      "and the injection rate, and that doses of two agents add. A 2025 review of high-volume fascial plane blocks " +
      "advises calculating the weight-based dose, aspirating and injecting in increments, and lowering the " +
      "concentration as the volume rises so the total stays under the maximum (Bailey 2025).",
    sources: LOCAL_SOURCES,
  };
}

export const macViews: CalcView[] = [
  {
    title: "MAC values",
    body:
      "A meta-analysis of human MAC data gives isoflurane 1.17% at age 40 (95% limits about ±7%) and nitrous oxide " +
      "104%, with MAC falling about 6% per decade of age (Mapleson 1996). The isoflurane figure here (1.15%) and " +
      "Morgan & Mikhail's (1.2%) both lie within those limits.",
    sources: ["mm7-ch8", "lit-mapleson1996"],
  },
  {
    title: "MAC-BAR",
    body:
      "In studies with 60% nitrous oxide and no opioid, the concentration that blocks the heart rate and blood " +
      "pressure response to incision in half of patients was about 1.3–1.6 MAC: desflurane and isoflurane 1.3 MAC " +
      "(Daniel 1998), sevoflurane 1.45 MAC in children aged 2–6 (Katoh 2000), halothane 1.45 and enflurane 1.6 MAC " +
      "(Roizen 1981). Fentanyl 1.5 mcg/kg lowered it to about 0.4–0.55 MAC (Daniel 1998). The MAC-BAR shown above " +
      "is about 1.1 MAC, below these figures for anesthesia without an opioid.",
    sources: ["lit-roizen1981", "lit-daniel1998", "lit-katoh2000"],
  },
];

/** Drips tab: the two presets whose ranges differ from the textbook (item 120). Keyed by the v1 drug name. */
export const dripViews: Record<string, CalcView> = {
  Norepinephrine: {
    title: "Textbook range",
    body:
      "Usual infusion 2–20 mcg/min, about 0.03–0.3 mcg/kg/min (Morgan & Mikhail 7e ch 14). Higher doses are given " +
      "in refractory septic shock: a 2023 systematic review found 'high-dose' norepinephrine usually meant 1 " +
      "mcg/kg/min or more (Antonucci 2023), so this slider's top of 0.5 mcg/kg/min is within reported use.",
    sources: ["mm7-ch14", "lit-antonucci2023"],
  },
  Nitroglycerin: {
    title: "Textbook range",
    body:
      "Infusion 0.5–5 mcg/kg/min, commonly from a 100 mcg/mL dilution (Morgan & Mikhail 7e ch 15). This slider " +
      "covers 0.1–3 mcg/kg/min.",
    sources: ["mm7-ch15"],
  },
};

/** V-D52e (D-52, TESTFLIGHT-REVIEW 119): the fasting deficit on the v1 Fluids tab. */
export const fluidsView: CalcView = {
  title: "Fasting deficit",
  body:
    "The deficit here is maintenance × hours fasted, as Morgan & Mikhail 7e ch 51 estimate it. The same chapter " +
    "says the real deficit is smaller because the kidneys conserve water, and that a patient allowed clear fluids up " +
    "to 2 h before surgery, or given IV maintenance, arrives with essentially none. Blood volume measured after a 10 h " +
    "fast was normal in healthy adults (Jacob 2008), and when a children's hospital cut routine deficit replacement " +
    "in short ambulatory cases, vasopressor use did not rise (Luo 2026). Read the deficit as an upper estimate; the " +
    "half-then-quarter schedule above is a convention the chapter does not give.",
  sources: ["mm7-ch51", "lit-jacob2008", "lit-luo2026"],
};

/**
 * V-D52e: allowable blood loss by the two textbook methods, beside v1's EBV × (Hct start − Hct lowest) / Hct start,
 * which is kept: it gives the smallest of the three figures. M&M 7e ch 51: 3 × the red cell volume lost, with blood
 * volume kept up. Barash 9e ch 17 (acute normovolemic hemodilution): EBV × (Hct start − Hct target) / average Hct.
 */
export function bloodViewV1(
  ebvMl: number,
  hctStart: number,
  hctLowest: number,
): CalcView | null {
  if (!(ebvMl > 0) || !(hctStart > hctLowest) || !(hctLowest > 0)) return null;
  const mm = ebvMl * ((hctStart - hctLowest) / 100) * 3;
  const barash =
    ebvMl * ((hctStart - hctLowest) / ((hctStart + hctLowest) / 2));
  return {
    title: "Allowable blood loss: textbook methods",
    body:
      `Morgan & Mikhail 7e ch 51 take 3 × the red cell volume lost, with blood volume kept up: ${fmt(mm)} mL here. ` +
      `Barash 9e ch 17 divide by the average of the two hematocrits: ${fmt(barash)} mL. The figure above divides by ` +
      "the starting hematocrit and is the smallest of the three. Morgan & Mikhail add that a patient with a normal " +
      "hematocrit is generally transfused only after losing more than 10–20% of blood volume, timed by the " +
      "procedure, the patient's conditions and the rate of loss.",
    sources: ["mm7-ch51", "barash9-ch17"],
  };
}

/**
 * V-D52h (D-52, GAS2-C2): the adopted view on pediatric succinylcholine, shown on the v1 Pediatric Drugs tab beside the
 * v1 weight rule, which D-30 keeps unchanged. Meakin 1989 is the dose-response study; M&M 7e ch 42 gives the textbook
 * range.
 */
export const pediatricSuxView: CalcView = {
  title: "Succinylcholine by age",
  body:
    "Gas follows the dose-response study (Meakin 1989): about 3 mg/kg IV for neonates and infants and 2 mg/kg for children, because infants need more per kilogram (90% twitch depression at about 0.5–0.6 mg/kg vs 0.35 mg/kg in children) and responses vary widely. M&M 7e ch 42 gives 2–3 mg/kg for infants and 1–1.5 mg/kg for older children. The dose above follows the app's original weight rule.",
  sources: ["lit-meakin1989", "mm7-ch42"],
};
