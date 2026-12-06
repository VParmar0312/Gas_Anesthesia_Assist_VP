/**
 * H-28a: what each limb block covers and what it often spares, in original words from M&M 7e ch 46 (Peripheral
 * Nerve Blocks; source mm7-ch46) and Barash 9e ch 36 (Peripheral Nerve Blockade; barash9-ch36). Regions are the ones
 * the books name; a gap is "covered by" another block only where a source says that block reaches it. Nothing here
 * says what dose or volume to use, and real spread varies with volume, approach and anatomy.
 */
export type Region =
  | "shoulder"
  | "upper arm"
  | "elbow"
  | "forearm"
  | "hand"
  | "hip"
  | "thigh"
  | "posterior thigh"
  | "knee"
  | "medial leg and ankle"
  | "lower leg"
  | "ankle"
  | "foot";

export const REGIONS: Region[] = [
  "shoulder",
  "upper arm",
  "elbow",
  "forearm",
  "hand",
  "hip",
  "thigh",
  "posterior thigh",
  "knee",
  "medial leg and ankle",
  "lower leg",
  "ankle",
  "foot",
];

export type Gap = {
  id: string;
  label: string;
  /** Blocks a source says reach it. */
  coveredBy: string[];
  source: string;
};

export const GAPS: Record<string, Gap> = {
  ulnar: {
    id: "ulnar",
    label: "Ulnar nerve (C8–T1): ulnar border of the forearm and hand",
    coveredBy: ["block-axillary", "block-infraclavicular", "block-ulnar"],
    source:
      "Spared by interscalene, sometimes by supraclavicular (M&M 7e ch 46); a primary target of the axillary block, and the infraclavicular block gives analgesia of the entire arm (Barash 9e ch 36)",
  },
  suprascapular: {
    id: "suprascapular",
    label: "Suprascapular nerve (shoulder joint)",
    coveredBy: [],
    source:
      "Not reliably blocked by a supraclavicular block, which is therefore not ideal for shoulder surgery without a suprascapular nerve block (M&M 7e ch 46)",
  },
  capeOfShoulder: {
    id: "capeOfShoulder",
    label:
      "Supraclavicular nerves (C3–C4): skin over the clavicle and top of the shoulder",
    coveredBy: ["block-cervical-plexus"],
    source:
      "May need a cervical plexus block added to an interscalene block for the shoulder or clavicle (M&M 7e ch 46)",
  },
  intercostobrachial: {
    id: "intercostobrachial",
    label: "Intercostobrachial nerve (T2): inner upper arm",
    coveredBy: [],
    source:
      "Spared by brachial plexus blocks; blocked separately by infiltration (M&M 7e ch 46; Barash 9e ch 36)",
  },
  musculocutaneous: {
    id: "musculocutaneous",
    label: "Musculocutaneous nerve: lateral forearm skin, elbow flexion",
    coveredBy: ["block-infraclavicular"],
    source:
      "Usually spared by an axillary block (leaves the plexus proximally; block it separately in coracobrachialis); the infraclavicular approach blocks it more consistently (M&M 7e ch 46; Barash 9e ch 36)",
  },
  axillaryNerve: {
    id: "axillaryNerve",
    label: "Axillary nerve: shoulder skin and deltoid",
    coveredBy: ["block-infraclavicular"],
    source:
      "Usually spared by an axillary block; the infraclavicular approach blocks it more consistently (M&M 7e ch 46; Barash 9e ch 36)",
  },
  medialBrachial: {
    id: "medialBrachial",
    label: "Medial brachial cutaneous nerve: medial upper arm",
    coveredBy: [],
    source:
      "Usually spared by an axillary block; blocked separately with the intercostobrachial (M&M 7e ch 46; Barash 9e ch 36)",
  },
  saphenous: {
    id: "saphenous",
    label: "Saphenous nerve: medial leg and ankle",
    coveredBy: ["block-femoral", "block-adductor-canal"],
    source:
      "No sciatic block covers the medial leg and ankle; a saphenous (adductor canal) or femoral block completes anesthesia below the knee (M&M 7e ch 46; Barash 9e ch 36)",
  },
  obturator: {
    id: "obturator",
    label: "Obturator nerve: variable medial thigh and knee, hip joint",
    coveredBy: [],
    source:
      "A femoral block does not reliably reach it (the '3-in-1' spread failed); knee surgery needs the femoral and obturator nerves (Barash 9e ch 36)",
  },
};

export type Coverage = {
  blockId: string;
  name: string;
  covers: Region[];
  spares: string[];
  note: string;
  sources: string[];
};

export const blockCoverage: Coverage[] = [
  {
    blockId: "block-interscalene",
    name: "Interscalene",
    covers: ["shoulder", "upper arm"],
    spares: ["ulnar", "capeOfShoulder", "intercostobrachial"],
    note: "Roots C5–C7 are blocked most densely; not appropriate for surgery at or below the elbow (M&M 7e ch 46). Barash 9e ch 36 adds the forearm but calls it often insufficient for the hand.",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-supraclavicular",
    name: "Supraclavicular",
    covers: ["elbow", "forearm", "hand"],
    spares: ["suprascapular", "ulnar", "intercostobrachial"],
    note: "Dense anesthesia for procedures at or below the elbow; targets the trunks and divisions (M&M 7e ch 46; Barash 9e ch 36).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-infraclavicular",
    name: "Infraclavicular",
    covers: ["elbow", "forearm", "hand"],
    spares: ["intercostobrachial"],
    note: "Blocks the cords; at or below the elbow; the upper arm and shoulder are not fully anesthetized (M&M 7e ch 46). Reaches the musculocutaneous and axillary nerves more consistently than an axillary block (Barash 9e ch 36).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-axillary",
    name: "Axillary",
    covers: ["elbow", "forearm", "hand"],
    spares: [
      "musculocutaneous",
      "axillaryNerve",
      "medialBrachial",
      "intercostobrachial",
    ],
    note: "Ulnar, median and radial nerves are the targets; several injections may be needed (M&M 7e ch 46; Barash 9e ch 36).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-femoral",
    name: "Femoral",
    covers: ["hip", "thigh", "knee", "medial leg and ankle"],
    spares: ["obturator"],
    note: "Analgesia for hip, thigh, knee and (through the saphenous nerve) ankle procedures; seldom adequate surgical anesthesia alone; weakens the hip flexors and knee extensors (M&M 7e ch 46; Barash 9e ch 36).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-fascia-iliaca",
    name: "Fascia iliaca",
    covers: ["hip", "thigh", "knee"],
    spares: [],
    note: "Same goal as a femoral block (analgesia of the hip, thigh and knee) by spread under the fascia iliaca to the lumbar plexus branches (M&M 7e ch 46).",
    sources: ["mm7-ch46"],
  },
  {
    blockId: "block-adductor-canal",
    name: "Adductor canal",
    covers: ["knee", "medial leg and ankle"],
    spares: [],
    note: "Analgesia of the knee and medial leg with less quadriceps weakness than a femoral block, which helps walking after knee replacement (M&M 7e ch 46).",
    sources: ["mm7-ch46"],
  },
  {
    blockId: "block-sciatic-subgluteal",
    name: "Sciatic (proximal)",
    covers: ["posterior thigh", "knee", "lower leg", "ankle", "foot"],
    spares: ["saphenous"],
    note: "Sciatic block is indicated for the posterior thigh, knee, lower leg, ankle and foot (M&M 7e ch 46).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
  {
    blockId: "block-popliteal-sciatic",
    name: "Popliteal sciatic",
    covers: ["lower leg", "ankle", "foot"],
    spares: ["saphenous"],
    note: "Excellent for foot and ankle surgery and spares most of the hamstrings; with a saphenous or femoral block, complete anesthesia below the knee (M&M 7e ch 46).",
    sources: ["mm7-ch46"],
  },
  {
    blockId: "block-ankle",
    name: "Ankle",
    covers: ["foot"],
    spares: [],
    note: "Five nerves (tibial, sural, saphenous, deep and superficial peroneal) for foot surgery; the foot is usually anesthetized within 15 minutes (M&M 7e ch 46; Barash 9e ch 36).",
    sources: ["mm7-ch46", "barash9-ch36"],
  },
];

export const coverageFor = (blockId: string) =>
  blockCoverage.find((c) => c.blockId === blockId);

export type Comparison = {
  together: Region[];
  closed: { gap: Gap; sparedBy: string; coveredBy: string }[];
  open: { gap: Gap; sparedBy: string[] }[];
};

/** What two (or more) blocks cover together, which gaps one block's partner closes, and which stay open. */
export function compareBlocks(blockIds: string[]): Comparison {
  const chosen = blockIds
    .map(coverageFor)
    .filter((c): c is Coverage => Boolean(c));
  const regions = new Set(chosen.flatMap((c) => c.covers));
  const together = REGIONS.filter((r) => regions.has(r));
  const closed: Comparison["closed"] = [];
  const openMap = new Map<string, string[]>();
  for (const c of chosen)
    for (const g of c.spares) {
      const gap = GAPS[g];
      const partner = chosen.find(
        (o) => o !== c && gap.coveredBy.includes(o.blockId),
      );
      if (partner)
        closed.push({ gap, sparedBy: c.name, coveredBy: partner.name });
      else openMap.set(g, [...(openMap.get(g) ?? []), c.name]);
    }
  const open = [...openMap].map(([g, sparedBy]) => ({
    gap: GAPS[g],
    sparedBy,
  }));
  return { together, closed, open };
}
