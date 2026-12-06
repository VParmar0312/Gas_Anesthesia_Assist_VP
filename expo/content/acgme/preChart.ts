/**
 * E-06a1: a dictated (or typed) pre-chart sorted into sections by the headings a resident says while reading the
 * chart: "past medical history ...", "surgical history ...", "meds ...", "allergies ...", "social ...", "prior
 * anesthetics ...", "airway ...", "labs ...", "plan ...". Runs on de-identified text only (the screen de-identifies
 * first) and sends nothing. The words before the first heading are the opening line ("67 yo M for lap chole").
 */

export type PreChartKey =
  | "pmh"
  | "psh"
  | "meds"
  | "allergies"
  | "social"
  | "family"
  | "anesthesia"
  | "airway"
  | "labs"
  | "plan";

export const PRE_CHART_LABELS: Record<PreChartKey, string> = {
  pmh: "Past medical history",
  psh: "Past surgical history",
  meds: "Medications",
  allergies: "Allergies",
  social: "Social history",
  family: "Family history",
  anesthesia: "Prior anesthetics",
  airway: "Airway",
  labs: "Labs and studies",
  plan: "Plan",
};

/** Spoken or typed headings, longest first within each section so "past medical history" wins over "history". */
const HEADINGS: [PreChartKey, string[]][] = [
  [
    "pmh",
    ["past medical history", "medical history", "pmh", "pmhx", "comorbidities"],
  ],
  [
    "psh",
    [
      "past surgical history",
      "surgical history",
      "prior surgeries",
      "previous surgeries",
      "psh",
      "pshx",
    ],
  ],
  ["meds", ["home medications", "home meds", "medications", "meds"]],
  ["allergies", ["no known drug allergies", "allergies", "allergy", "nkda"]],
  ["social", ["social history", "social", "shx"]],
  ["family", ["family history", "fhx"]],
  [
    "anesthesia",
    [
      "prior anesthetics",
      "previous anesthetics",
      "prior anesthesia",
      "previous anesthesia",
      "anesthesia history",
      "anesthetic history",
      "anesthetic complications",
    ],
  ],
  ["airway", ["airway exam", "airway"]],
  ["labs", ["labs", "studies", "ekg", "ecg", "echo"]],
  ["plan", ["anesthetic plan", "the plan is", "plan"]],
];

/** Headings whose own words are content (NKDA is both the heading and the answer). */
const KEEP_HEADING = new Set([
  "nkda",
  "no known drug allergies",
  "ekg",
  "ecg",
  "echo",
]);

export type PreChartSection = { key: PreChartKey; label: string; text: string };
export type PreChart = { opening: string; sections: PreChartSection[] };

const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function splitPreChart(text: string): PreChart {
  const cues: { key: PreChartKey; at: number; end: number; keep: boolean }[] =
    [];
  const low = text.toLowerCase();
  for (const [key, words] of HEADINGS)
    for (const w of words) {
      // A heading starts the text or follows a sentence or clause break, and is followed by a colon, a dash, a comma,
      // "is"/"includes"/"of", or simply the content (dictation has no colons).
      const re = new RegExp(
        `(?:^|[.;:\\n]\\s*|,\\s+)(${escape(w)})\\b\\s*(?::|-|,|\\bis\\b|\\bincludes?\\b|\\bincluding\\b|\\bof\\b)?\\s*`,
        "gi",
      );
      for (const m of low.matchAll(re)) {
        const at = (m.index ?? 0) + m[0].indexOf(m[1]);
        if (cues.some((c) => at >= c.at && at < c.end)) continue;
        cues.push({
          key,
          at,
          end: (m.index ?? 0) + m[0].length,
          keep: KEEP_HEADING.has(w),
        });
      }
    }
  cues.sort((a, b) => a.at - b.at);
  // Drop a cue that starts inside an earlier cue's heading ("plan" inside "anesthetic plan").
  const kept = cues.filter(
    (c, i) => !cues.some((d, j) => j !== i && d.at < c.at && c.at < d.end),
  );
  const clean = (s: string) =>
    s.replace(/^[\s.,;:-]+|[\s,;:-]+$/g, "").replace(/\s+/g, " ");
  const opening = clean(text.slice(0, kept[0]?.at ?? text.length)).replace(
    /\.$/,
    "",
  );
  const byKey = new Map<PreChartKey, string[]>();
  kept.forEach((c, i) => {
    const stop = kept[i + 1]?.at ?? text.length;
    const body = clean(text.slice(c.keep ? c.at : c.end, stop));
    if (!body) return;
    if (!byKey.has(c.key)) byKey.set(c.key, []);
    byKey.get(c.key)!.push(body);
  });
  const order = HEADINGS.map(([k]) => k);
  const sections = order
    .filter((k) => byKey.has(k))
    .map((k) => ({
      key: k,
      label: PRE_CHART_LABELS[k],
      text: byKey.get(k)!.join("; "),
    }));
  return { opening, sections };
}

/** The text the plan parser reads: the opening line (age, procedure) and the plan section. */
export function planTextFrom(chart: PreChart): string {
  const plan = chart.sections.find((s) => s.key === "plan")?.text ?? "";
  return [chart.opening, plan].filter(Boolean).join(". ");
}
