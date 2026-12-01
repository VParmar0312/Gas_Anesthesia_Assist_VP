/**
 * G-34: opioid equianalgesic conversion.
 *
 * Every entry is expressed as oral morphine mg per unit of the drug (OME per unit), so that a conversion is one
 * multiplication into oral morphine and one division out of it. Where the source gives a range, the entry keeps both
 * ends and the result is a range; nothing is averaged.
 *
 * Sources:
 * - Barash 9e Table 55-12 (Opioid Equianalgesic Dosing): doses equal to morphine 10 mg IV = 30 mg oral. OME per unit
 *   = 30 ÷ the table's dose (hydromorphone IV 1.5–2 mg → 15–20; oral 6–8 mg → 3.75–5; hydrocodone 30–45 mg →
 *   0.667–1; oxycodone 20 mg → 1.5; oxymorphone IV 1 mg → 30, oral 10 mg → 3; fentanyl 100 mcg → 0.3 per mcg;
 *   meperidine IV 100 mg → 0.3, oral 300 mg → 0.1; codeine oral 200 mg → 0.15; levorphanol oral 4 mg → 7.5).
 * - CDC Clinical Practice Guideline for Prescribing Opioids for Pain, 2022 (MMWR Recomm Rep 71(3), Table): MME
 *   conversion factors for drugs the Barash table does not list: tramadol 0.2, tapentadol 0.4, transdermal fentanyl
 *   2.4 per mcg/h (gives MME per day). Its oral factors for codeine 0.15, oxycodone 1.5, oxymorphone 3, hydromorphone
 *   5 and hydrocodone 1 fall within the Barash values above.
 * - Barash 9e ch 55 (opioid-dependent patient): because cross-tolerance is incomplete, give the new opioid at less than
 *   50% of the calculated equianalgesic dose.
 *
 * Not converted: methadone (Barash: "the conversion ratio for methadone is variable"; oral morphine:methadone runs
 * from 3:1 below 100 mg/day to 20:1 above 1,000 mg/day, Table 55-15) and buprenorphine (partial agonist; CDC
 * excludes it). Transdermal fentanyl is a starting drug only (CDC caution 5: absorption varies with heat and other
 * factors).
 */

export interface OpioidEntry {
  name: string;
  /** Dose unit the user enters. */
  unit: "mg" | "mcg" | "mcg/h";
  /** Oral morphine mg per unit, low and high end (equal when the source gives one value). */
  ome: readonly [number, number];
  source: "barash9-ch55" | "cdc-opioid-2022";
  /** False when the drug may be converted from but not to. */
  target: boolean;
}

const b = (
  name: string,
  unit: OpioidEntry["unit"],
  tableDose: readonly [number, number],
): OpioidEntry => ({
  name,
  unit,
  // 30 mg oral morphine ÷ the table's equianalgesic dose; the larger table dose gives the smaller factor.
  ome: [30 / tableDose[1], 30 / tableDose[0]],
  source: "barash9-ch55",
  target: true,
});

export const OPIOIDS: readonly OpioidEntry[] = [
  b("Morphine IV", "mg", [10, 10]),
  b("Morphine oral", "mg", [30, 30]),
  b("Hydromorphone IV", "mg", [1.5, 2]),
  b("Hydromorphone oral", "mg", [6, 8]),
  b("Fentanyl IV", "mcg", [100, 100]),
  b("Oxycodone oral", "mg", [20, 20]),
  b("Hydrocodone oral", "mg", [30, 45]),
  b("Oxymorphone IV", "mg", [1, 1]),
  b("Oxymorphone oral", "mg", [10, 10]),
  b("Meperidine IV", "mg", [100, 100]),
  b("Meperidine oral", "mg", [300, 300]),
  b("Codeine oral", "mg", [200, 200]),
  b("Levorphanol oral", "mg", [4, 4]),
  {
    name: "Tramadol oral",
    unit: "mg",
    ome: [0.2, 0.2],
    source: "cdc-opioid-2022",
    target: true,
  },
  {
    name: "Tapentadol oral",
    unit: "mg",
    ome: [0.4, 0.4],
    source: "cdc-opioid-2022",
    target: true,
  },
  {
    name: "Fentanyl patch",
    unit: "mcg/h",
    ome: [2.4, 2.4],
    source: "cdc-opioid-2022",
    target: false,
  },
];

export const opioidByName = (name: string | undefined) =>
  OPIOIDS.find((o) => o.name === name);

export interface OpioidConversion {
  /** Oral morphine equivalent of the entered dose (for the patch: per day), low and high. */
  ome: [number, number];
  /** IV morphine equivalent (oral ÷ 3, Barash Table 55-12: 10 mg IV = 30 mg oral). */
  ivMorphine: [number, number];
  /** Calculated equianalgesic dose of the new drug, low and high, in the new drug's unit. */
  equianalgesic: [number, number];
  /** After the reduction for incomplete cross-tolerance. */
  reduced: [number, number];
}

/**
 * Converts `dose` of `from` into `to`, then reduces by `reductionPercent` (0–100). Ranges widen correctly: the low end
 * of the new dose comes from the low OME of the old drug divided by the high OME of the new one.
 */
export function convertOpioid(
  from: OpioidEntry,
  to: OpioidEntry,
  dose: number,
  reductionPercent: number,
): OpioidConversion {
  if (!to.target) throw Error(`${to.name} is not a conversion target.`);
  if (!(dose > 0)) throw Error("Enter a dose above 0.");
  if (!(reductionPercent >= 0 && reductionPercent < 100))
    throw Error("Reduction must be at least 0% and below 100%.");
  const ome: [number, number] = [dose * from.ome[0], dose * from.ome[1]];
  const equianalgesic: [number, number] = [
    ome[0] / to.ome[1],
    ome[1] / to.ome[0],
  ];
  const keep = 1 - reductionPercent / 100;
  return {
    ome,
    ivMorphine: [ome[0] / 3, ome[1] / 3],
    equianalgesic,
    reduced: [equianalgesic[0] * keep, equianalgesic[1] * keep],
  };
}

/** "4.5 mg" or "3.8–5 mg"; one decimal below 10, whole numbers from 10 up. */
export function formatRange([lo, hi]: readonly [number, number], unit: string) {
  const f = (x: number) =>
    (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString(
      "en-US",
      {
        useGrouping: false,
      },
    );
  return f(lo) === f(hi) ? `${f(lo)} ${unit}` : `${f(lo)}–${f(hi)} ${unit}`;
}
