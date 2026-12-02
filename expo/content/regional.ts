import type { Entry } from "./catalog";
/**
 * Phase H: regional anesthesia atlas, one record per block (H-07 onward). Each block becomes a Library topic with the
 * same sections, so every block reads the same way. Images come later under the licence policy (H-02, H-03, H-31);
 * text is summarized in original words from the cited chapter.
 */
export interface Block {
  id: string;
  title: string;
  aliases: string[];
  summary: string;
  indications: string;
  ultrasound: string;
  volume: string;
  anatomy: string;
  cautions: string;
  sources: string[];
  related: string[];
}

export const blocks: Block[] = [
  {
    id: "block-interscalene",
    title: "Interscalene block",
    aliases: ["interscalene", "ISB", "shoulder block", "brachial plexus roots"],
    summary:
      "Shoulder and proximal humerus; spares C8–T1 and blocks the phrenic nerve.",
    indications:
      "Shoulder and upper arm surgery. Roots C5–C7 are blocked most densely and the ulnar nerve (C8–T1) is usually spared, so it does not suit surgery at or below the elbow. For the whole shoulder or clavicle surgery, the supraclavicular nerves (C3–C4, cervical plexus) and intercostobrachial nerve (T2) may need separate blocks. Continuous catheters give strong analgesia after shoulder surgery.",
    ultrasound:
      "Supine, head turned 30° or less away; a pad under the head and shoulder can make room for the hands. High-frequency linear probe across the interscalene groove at about C6 (cricoid level), short axis. The plexus usually shows as three hypoechoic circles between the anterior and middle scalene (C5, C6, C7, or C5 and two C6 rootlets). In-plane, from posterolateral, advancing anteromedially through the middle scalene; aim between the two most superficial nerves (usually C5 and C6). Keep tip and shaft in view.",
    volume:
      "About 10 mL for postoperative analgesia; 20–30 mL for surgical anesthesia. More volume means more phrenic nerve block. Check the total against the local anesthetic maximum.",
    anatomy:
      "The brachial plexus forms from the ventral rami of C5–T1 and passes between the anterior and middle scalene at the level of the cricoid cartilage (C6). The external jugular vein often crosses the groove there; the carotid artery and internal jugular vein lie anterior to the anterior scalene.",
    cautions:
      "Ipsilateral phrenic nerve block is almost certain (less with low-volume ultrasound techniques): consider severe lung disease and contralateral phrenic palsy; bilateral interscalene blocks are contraindicated. Horner syndrome and hoarseness (recurrent laryngeal nerve) are common; with contralateral vocal cord palsy, respiratory distress can follow. Vertebral artery injection (as little as 1 mL can cause a seizure), neuraxial spread, cord injury and pneumothorax are reported, mainly without ultrasound. Usual contraindications: infection at the site, severe coagulopathy, local anesthetic allergy, refusal.",
    sources: ["mm7-ch46"],
    related: ["block-supraclavicular", "local-max", "block-plan", "last"],
  },
  {
    id: "block-supraclavicular",
    title: "Supraclavicular block",
    aliases: [
      "supraclavicular",
      "SCB",
      "spinal of the arm",
      "brachial plexus divisions",
    ],
    summary: "Dense anesthesia at or below the elbow; corner-pocket injection.",
    indications:
      "Surgery at or distal to the elbow, with rapid, dense onset. It does not reliably block the suprascapular nerve, so it is not ideal for shoulder surgery unless that nerve is blocked too. The ulnar nerve can be spared; trace the plexus up and down to find the lower trunk. Catheters here give poorer analgesia than infraclavicular catheters and move more.",
    ultrasound:
      "Supine, head turned about 30° away. Linear high-frequency probe in the supraclavicular fossa above the clavicle, tilted slightly toward the chest. Find the subclavian artery, the first rib (bright line deep to it) and the pleura (moves with breathing). The plexus is a cluster of hypoechoic discs superficial and posterolateral to the artery, usually the trunk divisions. In-plane from posterolateral, advancing medially toward the artery; aspirate and inject in increments, often in several places, watching spread around the plexus. The corner pocket between artery, plexus and first rib is the most important site.",
    volume:
      "Highly variable, about 20–30 mL. Keeping the injection to the corner pocket has been reported to reduce phrenic block while giving surgical anesthesia.",
    anatomy:
      "The trunks pass over the first rib beside the subclavian artery and divide into anterior and posterior divisions behind the clavicle; the plexus is compact here, which explains the fast, dense block.",
    cautions:
      "Nearly half of patients have ipsilateral phrenic palsy (less with smaller volumes); use the same patient selection as for interscalene. Horner syndrome and recurrent laryngeal palsy can occur. Pneumothorax and subclavian artery puncture remain possible, though less likely with ultrasound.",
    sources: ["mm7-ch46"],
    related: ["block-interscalene", "local-max", "block-plan", "last"],
  },
  {
    id: "block-infraclavicular",
    title: "Infraclavicular block",
    aliases: ["infraclavicular", "ICB", "brachial plexus cords"],
    summary:
      "At or below the elbow at the cords; the best site for an arm catheter.",
    indications:
      "Surgery at or distal to the elbow, blocking the plexus at the cords. The upper arm and shoulder are not fully covered, and the intercostobrachial nerve (T2) is spared, as with every brachial plexus approach. Catheters here give better analgesia than supraclavicular or axillary catheters.",
    ultrasound:
      "Supine; abducting the arm to 90° greatly improves the view (a splint may need removing, and a fractured limb may need analgesia to position). High-frequency linear probe for resolution, or small curvilinear for a better needle view at this steep angle, in the parasagittal plane about 2 cm medial and 2 cm caudal to the coracoid. Find the axillary artery and vein in cross-section; the lateral, posterior and medial cords sit cephalad, posterior and caudad to the artery. A long (10 cm) needle enters 1–3 cm cephalad to the probe; the target is between the artery and the posterior cord, which is also where a catheter goes.",
    volume:
      "A single 30 mL injection between the axillary artery and the posterior cord works as well as separate injections at each cord.",
    anatomy:
      "Beyond the first rib, below the clavicle and deep to pectoralis minor, the divisions regroup as lateral, medial and posterior cords, named for their position around the axillary artery.",
    cautions:
      "Vascular puncture and pneumothorax are possible but less common than with the supraclavicular approach. Consider another approach with an indwelling catheter in the same subclavian region or a transvenous pacemaker on that side.",
    sources: ["mm7-ch46"],
    related: ["block-supraclavicular", "block-axillary", "local-max", "last"],
  },
  {
    id: "block-axillary",
    title: "Axillary block",
    aliases: ["axillary", "AXB", "brachial plexus terminal nerves"],
    summary:
      "Forearm and hand; separate injections around each terminal nerve.",
    indications:
      "Surgery distal to the elbow. The axillary, musculocutaneous and medial brachial cutaneous nerves leave the plexus above the injection site and are usually spared; block the musculocutaneous nerve separately if surgery involves the lateral forearm. Few contraindications.",
    ultrasound:
      "Supine with the arm abducted 90° (or the hand behind the head), head turned away; mark the axillary pulse. High-frequency linear probe across the axillary artery and veins. The needle enters on the superior (lateral) side of the probe and is advanced inferiorly (medially). Target each nerve separately around the artery: median, ulnar and radial, and the musculocutaneous nerve between the heads of coracobrachialis or between coracobrachialis and biceps.",
    volume:
      "5–10 mL around each nerve, because fascia often separates the nerves at this level; with four nerves that can reach 20–40 mL, so check the total against the local anesthetic maximum.",
    anatomy:
      "At the lateral border of pectoralis minor the cords become terminal nerves arranged around the axillary artery; their positions vary. The musculocutaneous nerve ends as the lateral antebrachial cutaneous nerve.",
    cautions:
      "Consider infection at the site, neuropathy and bleeding risk. The axilla is very vascular, so local anesthetic can be absorbed through small veins injured by the needle. A poor site for a catheter: much weaker analgesia than infraclavicular, and possibly more infection and dislodgement.",
    sources: ["mm7-ch46"],
    related: ["block-infraclavicular", "local-max", "last"],
  },
];

export const blockEntries: Entry[] = blocks.map((b) => ({
  id: b.id,
  kind: "topic",
  title: b.title,
  summary: b.summary,
  aliases: [...b.aliases, "regional", "nerve block"],
  sources: b.sources,
  quick: [
    { title: "Indications", body: b.indications },
    { title: "Ultrasound and needle", body: b.ultrasound },
    { title: "Volume", body: b.volume },
  ],
  learn: [
    { title: "Anatomy", body: b.anatomy },
    { title: "Complications and cautions", body: b.cautions },
  ],
  related: b.related,
}));
