/**
 * H-34: pre-block checklist and block note. Items from Barash 9e ch 36 (preparation, monitoring, documentation) and
 * M&M 7e ch 46 (preparation). The note holds only block details: there is no field for any patient identifier (D-07).
 */
import { blocks } from "./regional";

export interface CheckItem {
  id: string;
  stage: "Before" | "During" | "After";
  label: string;
  source: "barash9-ch36" | "mm7-ch46";
}

export const blockChecklist: CheckItem[] = [
  {
    id: "consent",
    stage: "Before",
    label: "Risks and benefits discussed; consent obtained",
    source: "barash9-ch36",
  },
  {
    id: "site",
    stage: "Before",
    label: "Pre-block check: block and side confirmed at the site",
    source: "barash9-ch36",
  },
  {
    id: "monitors",
    stage: "Before",
    label:
      "ECG, noninvasive blood pressure and pulse oximetry on; end-tidal CO₂ if sedated",
    source: "barash9-ch36",
  },
  {
    id: "oxygen",
    stage: "Before",
    label: "Supplemental oxygen and resuscitation equipment at hand",
    source: "mm7-ch46",
  },
  {
    id: "drugs",
    stage: "Before",
    label:
      "Emergency drugs: atropine, epinephrine, phenylephrine, ephedrine, propofol, midazolam, succinylcholine, 20% lipid emulsion with the LAST guideline",
    source: "barash9-ch36",
  },
  {
    id: "dose",
    stage: "Before",
    label:
      "Total local anesthetic checked against the maximum (all blocks together)",
    source: "mm7-ch46",
  },
  {
    id: "sedation",
    stage: "Before",
    label: "Sedation titrated so the patient still answers to voice",
    source: "mm7-ch46",
  },
  {
    id: "sterile",
    stage: "Before",
    label: "Sterile technique; operator and screen positioned comfortably",
    source: "mm7-ch46",
  },
  {
    id: "increments",
    stage: "During",
    label: "Needle tip seen; aspirate and inject in increments",
    source: "mm7-ch46",
  },
  {
    id: "conscious",
    stage: "During",
    label:
      "Level of consciousness checked often (vasovagal episodes are common)",
    source: "barash9-ch36",
  },
  {
    id: "observe",
    stage: "After",
    label:
      "Watched for systemic toxicity for 30 minutes after a peripheral block",
    source: "barash9-ch36",
  },
  {
    id: "limb",
    stage: "After",
    label:
      "Insensate limb protected; instructions given if the block has not regressed",
    source: "barash9-ch36",
  },
  {
    id: "document",
    stage: "After",
    label: "Block documented",
    source: "barash9-ch36",
  },
];

export const SIDES = ["Left", "Right", "Bilateral", "Midline"] as const;
export const GUIDANCE = [
  "Ultrasound",
  "Ultrasound and nerve stimulator",
  "Nerve stimulator",
  "Landmark",
] as const;

export interface BlockNote {
  block: string;
  side: string;
  agent: string;
  percent: string;
  volumeMl: string;
  guidance: string;
  catheter: string;
  checked: string[];
}

export const blockNames = blocks.map((b) => b.title);

/** Plain-text note; mg = percent × 10 × mL (w/v). Refuses to build without block, side and a valid dose. */
export function blockNoteText(n: BlockNote) {
  if (!n.block || !n.side) throw Error("Choose the block and side.");
  const pct = Number(n.percent),
    ml = Number(n.volumeMl);
  if (!(pct > 0) || !(ml > 0))
    throw Error("Enter the concentration and volume.");
  const mg = Math.round(pct * 10 * ml * 10) / 10;
  const done = blockChecklist.filter((i) => n.checked.includes(i.id));
  const missing = blockChecklist.filter((i) => !n.checked.includes(i.id));
  return [
    `Block: ${n.block}, ${n.side.toLowerCase()}.`,
    `Local anesthetic: ${n.agent || "agent not recorded"} ${pct}%, ${ml} mL (${mg} mg).`,
    `Guidance: ${n.guidance || "not recorded"}. Catheter: ${n.catheter || "not recorded"}.`,
    `Checklist: ${done.length} of ${blockChecklist.length} confirmed.`,
    ...(missing.length
      ? [
          `Not confirmed: ${missing.map((i) => i.label.split(";")[0].split(":")[0]).join("; ")}.`,
        ]
      : []),
  ].join("\n");
}
