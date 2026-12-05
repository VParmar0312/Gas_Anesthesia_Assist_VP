/**
 * H-33: candidate blocks by operation. Every pairing restates an indication already on the block's page (content/
 * regional.ts) with its source; nothing here is new clinical content. Links Phase M case setups to blocks later.
 */
export interface BlockOption {
  blockId: string;
  why: string;
}

export const blockSelection: Record<string, BlockOption[]> = {
  "Shoulder or proximal humerus": [
    {
      blockId: "block-interscalene",
      why: "C5–C7 most densely blocked; strong analgesia, catheter possible (M&M 7e ch 46)",
    },
    {
      blockId: "block-cervical-plexus",
      why: "Add for the supraclavicular nerves (C3–C4) when the whole shoulder must be covered (M&M 7e ch 46)",
    },
  ],
  Clavicle: [
    {
      blockId: "block-interscalene",
      why: "Brachial plexus component of clavicle surgery (M&M 7e ch 46)",
    },
    {
      blockId: "block-cervical-plexus",
      why: "Supraclavicular nerves (C3–C4) usually need a superficial cervical plexus block (M&M 7e ch 46)",
    },
  ],
  "Elbow, forearm or hand": [
    {
      blockId: "block-supraclavicular",
      why: "Dense, fast block at or below the elbow (M&M 7e ch 46)",
    },
    {
      blockId: "block-infraclavicular",
      why: "At or below the elbow; best site for an arm catheter (M&M 7e ch 46)",
    },
    {
      blockId: "block-axillary",
      why: "Distal to the elbow; separate injections per nerve, add musculocutaneous for the lateral forearm (M&M 7e ch 46)",
    },
  ],
  "Hip fracture or hip surgery": [
    {
      blockId: "block-peng",
      why: "Anterior capsule analgesia; better first-hour relief than infrainguinal fascia iliaca in one ED trial (Di Pietro 2025)",
    },
    {
      blockId: "block-fascia-iliaca",
      why: "Suprainguinal approach may reach the obturator nerve and hip articular branches (M&M 7e ch 46)",
    },
    {
      blockId: "block-femoral",
      why: "Analgesia for hip and thigh; quadriceps weakness, no weight bearing (M&M 7e ch 46)",
    },
  ],
  "Knee arthroplasty": [
    {
      blockId: "block-adductor-canal",
      why: "Knee analgesia with less quadriceps weakness; patients walked further on day 1 (M&M 7e ch 46)",
    },
    {
      blockId: "block-ipack",
      why: "Posterior knee; added benefit over adductor canal is mixed, routine use not supported (D'Souza 2021)",
    },
    {
      blockId: "block-femoral",
      why: "Knee analgesia with quadriceps weakness (M&M 7e ch 46)",
    },
  ],
  "Foot or ankle": [
    {
      blockId: "block-popliteal-sciatic",
      why: "Foot and ankle surgery, sparing much of the hamstrings (M&M 7e ch 46)",
    },
    {
      blockId: "block-adductor-canal",
      why: "Saphenous component needed for the medial leg and ankle joint (M&M 7e ch 46)",
    },
    {
      blockId: "block-ankle",
      why: "Foot surgery without tourniquet analgesia; no epinephrine (M&M 7e ch 46)",
    },
  ],
  "Breast or mastectomy": [
    {
      blockId: "block-paravertebral",
      why: "T3 and T5 for simple mastectomy, add T2 for axillary dissection (M&M 7e ch 46)",
    },
    {
      blockId: "block-pecs-serratus",
      why: "Pecs I/II or serratus plane: less invasive chest wall blocks (M&M 7e ch 46)",
    },
    {
      blockId: "block-erector-spinae",
      why: "Simpler alternative to paravertebral, with less analgesia in trials (M&M 7e ch 46)",
    },
  ],
  "Rib fractures or chest wall": [
    {
      blockId: "block-erector-spinae",
      why: "Rib fracture analgesia; large-volume plane block (M&M 7e ch 46)",
    },
    {
      blockId: "block-pecs-serratus",
      why: "Serratus anterior plane for the hemithorax (M&M 7e ch 46)",
    },
    {
      blockId: "block-paravertebral",
      why: "Thoracic wall anesthesia or analgesia, level by level (M&M 7e ch 46)",
    },
  ],
  "Inguinal hernia": [
    {
      blockId: "block-ilioinguinal",
      why: "Inguinal procedures including hernia repair and orchiopexy (Barash 9e ch 36)",
    },
    {
      blockId: "block-tap",
      why: "Lower abdominal wall below the umbilicus; may need supplementation for peritoneal traction (M&M 7e ch 46)",
    },
    { blockId: "block-paravertebral", why: "T10–L2 coverage (M&M 7e ch 46)" },
  ],
  "Midline laparotomy or umbilical hernia": [
    {
      blockId: "block-rectus-sheath",
      why: "Bilateral midline wall block; catheters are an alternative to thoracic epidural after laparotomy (M&M 7e ch 46)",
    },
  ],
  "Cesarean or laparoscopic gynecology": [
    {
      blockId: "block-quadratus-lumborum",
      why: "Clinical trials showed benefit; approaches not yet compared (M&M 7e ch 46)",
    },
    {
      blockId: "block-tap",
      why: "Analgesia below the umbilicus (M&M 7e ch 46)",
    },
  ],
  "Open nephrectomy or cholecystectomy": [
    {
      blockId: "block-paravertebral",
      why: "Unilateral open abdominal procedures (M&M 7e ch 46)",
    },
  ],
  "Carotid endarterectomy": [
    {
      blockId: "block-cervical-plexus",
      why: "Superficial and deep gave the same surgical anesthesia in trials (M&M 7e ch 46)",
    },
  ],
};
