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
  {
    id: "block-femoral",
    title: "Femoral nerve block",
    aliases: ["femoral", "FNB", "femoral nerve"],
    summary:
      "Analgesia for hip, thigh and knee; quadriceps weakness, no weight bearing.",
    indications:
      "Postoperative analgesia for hip, thigh and knee surgery, and for the medial leg and ankle through the saphenous nerve. Alone it seldom gives surgical anesthesia. Few complications and contraindications; consider infection at the site, a previous vascular graft and local lymphadenopathy.",
    ultrasound:
      "High-frequency linear probe at the inguinal crease: femoral artery and vein in cross-section under the fascia iliaca. The nerve lies lateral to the artery and deep to the fascia iliaca, spindle-shaped with a honeycomb texture; the bright area deep to the artery is an artifact, not the nerve. In-plane from the lateral edge of the probe, through sartorius and under the fascia iliaca to just lateral to the nerve; watch spread under the fascia and around the nerve. A catheter placed superficial to the nerve gives less motor block with the same analgesia.",
    volume:
      "The chapter gives no fixed volume for the single-injection femoral block; inject while watching spread under the fascia iliaca and around the nerve, and check the total against the local anesthetic maximum.",
    anatomy:
      "The femoral nerve supplies the main hip flexors and knee extensors and much of the sensation of the hip and thigh. Its most medial branch, the saphenous nerve, supplies the skin of the medial leg and the ankle joint.",
    cautions:
      "It is the only motor supply to the quadriceps: the knee buckles on weight bearing, so the patient and every caregiver must know not to bear weight until it wears off (fall risk). Complications are relatively uncommon.",
    sources: ["mm7-ch46"],
    related: [
      "block-fascia-iliaca",
      "block-adductor-canal",
      "local-max",
      "last",
    ],
  },
  {
    id: "block-fascia-iliaca",
    title: "Fascia iliaca block (infra- and suprainguinal)",
    aliases: [
      "fascia iliaca",
      "FICB",
      "SIFI",
      "suprainguinal fascia iliaca",
      "3-in-1",
    ],
    summary: "High-volume plane block for hip and thigh analgesia.",
    indications:
      'Analgesia of the hip, thigh and knee, like a femoral block, by filling the plane under the fascia iliaca so that local anesthetic reaches the lumbar plexus branches. The infrainguinal approach usually blocks the femoral and lateral femoral cutaneous nerves but rarely, if ever, the obturator nerve despite the old "3-in-1" name. The suprainguinal approach keeps spread in the pelvic bowl, where the femoral, lateral femoral cutaneous and obturator nerves lie closer together, and may reach the articular branches to the hip.',
    ultrasound:
      'Infrainguinal: find the femoral vessels and fascia iliaca as for a femoral block, trace the fascia laterally to sartorius, and enter lateral to the probe to pierce the fascia at about the lateral third of the inguinal ligament. Suprainguinal: linear probe parasagittal, slightly oblique, just medial to the anterior superior iliac spine and across the inguinal ligament; find the fascia iliaca on iliacus and the "bow tie" where internal oblique and sartorius meet; enter at or just below the ligament, pierce the fascia iliaca and watch spread between it and iliacus.',
    volume:
      "Large volumes: about 30–50 mL infrainguinal and 50–60 mL suprainguinal. At these volumes, choose a concentration that keeps the total under the local anesthetic maximum.",
    anatomy:
      "The femoral and lateral femoral cutaneous nerves run in the same plane between the fascia iliaca and the muscles beneath it; above the inguinal ligament the lumbar plexus branches lie closer together.",
    cautions:
      "A plane block: success depends on spread under the fascia, not on finding a nerve. The large volume makes the total dose the main limit; know the maximum and the signs of local anesthetic toxicity.",
    sources: ["mm7-ch46"],
    related: ["block-femoral", "local-max", "last"],
  },
  {
    id: "block-adductor-canal",
    title: "Adductor canal block",
    aliases: ["adductor canal", "ACB", "saphenous", "subsartorial"],
    summary:
      "Knee and medial leg analgesia with less quadriceps weakness than a femoral block.",
    indications:
      "Analgesia of the knee and medial leg, single injection or catheter. The quadriceps is weakened less than with a femoral block: after total knee arthroplasty, patients with adductor canal catheters walked further on day 1 than those with a femoral block or no block. With a sciatic block, a saphenous block completes anesthesia below the knee.",
    ultrasound:
      "Supine, knee slightly bent and leg turned out. Linear probe transverse on the medial thigh halfway between the anterior superior iliac spine and the top of the patella. The femoral artery and vein lie deep to sartorius with the saphenous nerve just anterior to the vessels. Needle 2–3 cm lateral to the probe, in-plane to the triangle deep to sartorius and anterior to the artery; aspirate before injecting. Distal (subsartorial) saphenous option: needle medial to lateral into the plane between sartorius and vastus medialis below the canal.",
    volume:
      "15–20 mL in the adductor canal. Saphenous alone: 5–10 mL in the sartorius–vastus medialis plane (subsartorial) or below the tibial tuberosity, or about 5 mL around the medial malleolus.",
    anatomy:
      "The canal is bounded by sartorius (medial), vastus medialis (anterior) and the adductors (posterior). It holds the saphenous nerve and may include the posterior division of the obturator nerve and the nerve to vastus medialis.",
    cautions:
      "The femoral vessels lie beside the target; aspirate and inject in increments. Some quadriceps weakness is still possible, so assess before walking.",
    sources: ["mm7-ch46"],
    related: ["block-femoral", "block-popliteal-sciatic", "local-max", "last"],
  },
  {
    id: "block-popliteal-sciatic",
    title: "Popliteal sciatic block",
    aliases: [
      "popliteal",
      "sciatic",
      "popliteal sciatic",
      "foot and ankle block",
    ],
    summary:
      "Foot and ankle surgery; add a saphenous block for the medial leg.",
    indications:
      "Foot and ankle surgery, sparing much of the hamstrings so the patient can lift the foot by bending the knee. No sciatic block covers the skin of the medial leg or the ankle joint capsule; add a saphenous (or femoral) block for complete anesthesia below the knee.",
    ultrasound:
      "Prone (lateral or supine with the leg raised is possible but harder). Linear probe transverse at the apex of the popliteal fossa: femur, biceps femoris, popliteal vessels and the sciatic nerve or its branches, usually superficial and lateral to the vessels at the medial edge of biceps femoris, 2–6 cm deep. In-plane from lateral, through biceps femoris. For surgical anesthesia surround the nerve on all sides with several redirections; for analgesia one injection deep or superficial to the nerve is enough.",
    volume:
      "The chapter gives no fixed volume: inject in increments until spread surrounds the nerve (surgery) or lies beside it (analgesia). Injection inside the paraneural sheath speeds onset and lowers the volume needed for a surgical block.",
    anatomy:
      "The sciatic nerve (L4–S3) leaves the pelvis through the greater sciatic foramen and divides into tibial and common peroneal nerves in or just above the popliteal fossa. The fossa is bounded by biceps femoris laterally and semitendinosus and semimembranosus medially; the artery lies beside semitendinosus, the vein lateral to it, and the nerves superficial and lateral to the vein.",
    cautions:
      "The main site-specific risk is puncture of the popliteal vessels. In a subparaneural injection, avoid injecting into the fascicles, which can cause permanent axonal injury; it adds little when surgical anesthesia is not needed or for catheters.",
    sources: ["mm7-ch46"],
    related: ["block-adductor-canal", "local-max", "last"],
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
