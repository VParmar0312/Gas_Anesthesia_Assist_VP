import type { Entry, Section } from "./catalog";
import { anticoagulantTable, type AnticoagulantRow } from "./anticoagulants";
import { sentences } from "./bodyLines";

/**
 * J-NEURAXIAL (owner request 29 Nov 2026; D-29, D-31): a bedside guide that organizes the anticoagulation table for
 * neuraxial and deep blocks. The per-agent rows are generated from content/anticoagulants.ts (already reconciled to
 * the ASRA 5th edition, row by row), never copied, so the guide cannot drift from the table. The v1 table and the 2.0
 * checklist stay as they are and are linked from this page.
 *
 * Every statement written here (not generated from the table) was read on 16 Dec 2026 in: Kopp SL, Vandermeulen E,
 * McBane RD, Perlas A, Leffert L, Horlocker T. Regional anesthesia in the patient receiving antithrombotic or
 * thrombolytic therapy: ASRA Pain Medicine Evidence-Based Guidelines (fifth edition). Reg Anesth Pain Med
 * 2026;51:1233–1261 (online 29 January 2025), doi:10.1136/rapm-2024-105766. Page numbers are the journal's.
 * Summarized in original words. Obstetric guidance is not added here: it waits for a reading of Chestnut 6e.
 */

const ASRA = "ASRA 5th edition (Kopp et al., Reg Anesth Pain Med 2026)";
const cite = (pages: string) => `Source: ${ASRA}, ${pages}.`;

/** The source line every hand-written section ends with; tests check each section has one. */
export const SOURCE_LINE =
  /^Source: ASRA 5th edition \(Kopp et al\., Reg Anesth Pain Med 2026\)/;

/** One table row as a section: its fields verbatim, labelled by the event they answer. */
export function agentSection(row: AnticoagulantRow): Section {
  return {
    title: row.name,
    body: [
      `Before needle or catheter placement: ${row.holdTime}`,
      `Restart, and catheter while on it: ${row.restartTime}`,
      `Lab: ${row.labCheck}`,
      `Notes: ${row.notes}`,
      `${cite("as in Gas's anticoagulation table")}`,
    ].join("\n"),
  };
}

const noLab = (lab: string) => /^(none|n\/a)$/i.test(lab.trim());

/** Rows whose lab check names a test, each with the table's words. */
export function labLines(rows = anticoagulantTable): string[] {
  return rows
    .filter((r) => !noLab(r.labCheck))
    .map((r) => `• ${r.name}: ${r.labCheck}`);
}

/** Every sentence of a row that changes with kidney function (it names CrCl), with the row's words, by field. */
export function renalLines(rows = anticoagulantTable): string[] {
  const fields = [
    ["holdTime", "Before placement"],
    ["restartTime", "Restart"],
    ["labCheck", "Lab"],
    ["notes", "Notes"],
  ] as const;
  const stop = (s: string) => (s.endsWith(".") ? s : `${s}.`);
  return rows.flatMap((r) => {
    const found = fields.flatMap(([f, label]) => {
      const hit = sentences(r[f]).filter((s) => /CrCl/.test(s));
      return hit.length ? [`${label}: ${hit.map(stop).join(" ")}`] : [];
    });
    return found.length ? [`• ${r.name}. ${found.join(" ")}`] : [];
  });
}

const timings: Section = {
  title: "Three timings, three questions",
  body: [
    '• Before needle or catheter placement: how long since the last dose? Each agent\'s row gives it as "Before needle or catheter placement".',
    "• Before catheter removal: for most agents the catheter comes out after the same interval as placement, for example 12 hours after low-dose LMWH or 4–6 hours after IV heparin.",
    "• A high DOAC dose given with a catheter in: 72 hours before removal (120 hours for dabigatran with CrCl 30–49 mL/min). Warfarin uses INR < 1.5 instead. The row's restart line says which rule applies.",
    "• After needle placement or catheter removal: how long until the next dose? For DOACs this depends on the planned dose: at least 24 hours before a high dose, at least 6 hours before a low dose.",
    '• "Low" and "high" dose replace "prophylactic" and "therapeutic". Poor kidney function, low weight, older age or P-glycoprotein inhibitors can make a usual low dose act as a high one.',
    "• The intervals were set at about 2 half-lives for a low dose and 5 half-lives for a high dose, using the half-life that matches the patient's kidney function.",
    cite("pp 1237, 1240–1241, 1245, 1247 and 1253"),
  ].join("\n"),
};

const deepBlocks: Section = {
  title: "Deep plexus and peripheral blocks",
  body: [
    "• Deep plexus or deep peripheral block: apply the neuraxial rules on this page (grade 1C).",
    "• Other plexus and peripheral blocks: decide placement, catheter care and removal by how compressible the site is, how vascular it is, and what bleeding there would cost (grade 2C).",
    "• Deep techniques named among the higher-risk ones include stellate ganglion, infraclavicular, lumbar sympathetic, lumbar plexus and paravertebral blocks.",
    "• In reported cases after deep blocks in anticoagulated patients, blood loss rather than nerve injury was the most serious harm.",
    "• The European ESAIC/ESRA guideline, summarized in the 5th edition, allows superficial blocks without a drug-free interval at any dose and applies the neuraxial rules to deep blocks.",
    cite("p 1255"),
  ].join("\n"),
};

const labs: Section = {
  title: "Labs before a block",
  body: [
    "• Heparin (IV or subcutaneous) for more than 4 days: check the platelet count; LMWH for more than 4 days: platelet count before needle placement (heparin-induced thrombocytopenia).",
    "• DOACs: when the interval is short, a drug level < 30 ng/mL is acceptable; for apixaban, rivaroxaban and edoxaban an anti-Xa ≤ 0.1 IU/mL also is.",
    "• LMWH: routine anti-Xa monitoring is not advised; if one is checked inside the interval, ≤ 0.1 IU/mL is the suggested level.",
    "• Platelet function tests help only when normal; an acceptable residual antiplatelet effect is not known.",
    "• Each agent's lab check, as the table gives it, is in the In-depth view.",
    cite("pp 1240–1241, 1244, 1246 and 1247"),
  ].join("\n"),
};

const kidneys: Section = {
  title: "Kidney function",
  body: [
    "• Longer intervals with poor kidney function come from the longer half-life; the table's rules by creatinine clearance:",
    ...renalLines(),
    "• High-dose LMWH: last dose at least 24 hours before; halve that last dose with CrCl 30–49 mL/min or < 30 mL/min.",
    cite("pp 1237 and 1246; agent lines as in Gas's anticoagulation table"),
  ].join("\n"),
};

const puncture: Section = {
  title: "After a bloody or difficult puncture",
  body: [
    "• Blood in the needle or catheter is not by itself a reason to cancel surgery: talk with the surgeon and decide for this case.",
    "• LMWH: start it 24 hours after surgery instead, agreed with the surgeon.",
    "• Apixaban and rivaroxaban labels: after a traumatic neuraxial puncture, delay the next dose 48 hours (apixaban) or 24 hours (rivaroxaban). The dabigatran and edoxaban labels say nothing on this.",
    cite("pp 1240, 1245 and 1246"),
  ].join("\n"),
};

const catheter: Section = {
  title: "Catheter in place",
  body: [
    "• IV heparin: remove the catheter 4–6 hours after the last dose with coagulation checked, then restart heparin 1 hour after removal (grade 1A).",
    "• Review the record daily for other drugs that affect clotting (antiplatelets, LMWH, oral anticoagulants) while a catheter is in (grade 1B).",
    "• Use a dilute local anesthetic and watch for new motor block, so a hematoma shows early.",
    "• Unplanned anticoagulation with an epidural catheter in: the acute pain service times removal from the clot risk, the need to continue the drug and the bleeding risk; a pharmacy alert on any antithrombotic order for a patient with an epidural infusion makes this possible.",
    cite("pp 1244, 1245, 1253 and 1255"),
  ].join("\n"),
};

const labByAgent: Section = {
  title: "Lab check by agent",
  body: [...labLines(), cite("as in Gas's anticoagulation table")].join("\n"),
};

export const neuraxialGuideQuick: Section[] = [
  timings,
  deepBlocks,
  labs,
  kidneys,
];

export const neuraxialGuideLearn: Section[] = [
  puncture,
  catheter,
  labByAgent,
  ...anticoagulantTable.map(agentSection),
];

export const neuraxialGuideEntry: Entry = {
  id: "neuraxial-antithrombotic-guide",
  kind: "topic",
  title: "Neuraxial and antithrombotic timing guide",
  summary: `When to place a needle, when to pull a catheter and when the next dose may follow, for ${anticoagulantTable.length} agents from the ASRA 5th edition; deep plexus and peripheral blocks follow the neuraxial rules; labs and kidney function change some intervals; the anticoagulation table and checklist stay one tap away.`,
  aliases: [
    "ASRA",
    "neuraxial anticoagulation",
    "anticoagulant timing",
    "antiplatelet neuraxial",
    "catheter removal",
    "epidural catheter removal",
    "spinal hematoma",
    "DOAC neuraxial",
    "deep plexus block",
    "deep block anticoagulation",
    "regional anesthesia anticoagulation",
  ],
  sources: ["asra"],
  quick: neuraxialGuideQuick,
  learn: neuraxialGuideLearn,
  related: ["anticoag", "gas-anticoag-table", "gas-drugs", "coagulation-labs"],
};
