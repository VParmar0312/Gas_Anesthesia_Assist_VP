/**
 * H-38: structured position, probe, structures, needle and local anesthetic fields for block pages, in original words
 * from Barash 9e ch 36 (Peripheral Nerve Blockade) and, for the shared panel, M&M 7e ch 16. A field is left out when
 * the source does not give it; the page then shows only what is sourced. Every block also keeps its M&M 7e ch 46 text.
 */
export interface BlockDetail {
  position?: string;
  probe: string;
  findOnScreen: string[];
  needle?: string;
  localAnesthetic: string;
  sources: string[];
}

/** Shown on every block page (Barash 9e ch 36 "Local Anesthetic Drug Selection"; M&M 7e ch 16). */
export const LOCAL_ANESTHETIC_GUIDE = [
  "Peripheral nerves need lower concentrations than epidurals, for example lidocaine 1–1.5% or bupivacaine 0.125–0.5%; lower concentrations also keep the total dose down when a large volume or several nerves are needed.",
  "The same dose lasts about 3–4 h in the epidural space, 12–14 h at the brachial plexus and 24–36 h on the sciatic nerve.",
  "Epinephrine 1:200,000–1:400,000 lowers blood levels and prolongs the block, much more for lidocaine (at least 50% longer) than for bupivacaine; leave it out near end arteries (digits, penis, ear) and in intravenous regional anesthesia.",
  "Dexamethasone or other steroids mixed with the local anesthetic can prolong a block by up to 50%, and clonidine adds analgesia; a mixture such as ropivacaine with mepivacaine has onset and duration between the two.",
  "Blood levels are highest after intercostal blocks, then caudal, epidural and brachial plexus blocks; doses of different local anesthetics add up, so check the total in the volume planner.",
]
  .map((l) => `• ${l}`)
  .join("\n");
export const LOCAL_ANESTHETIC_GUIDE_SOURCES = ["barash9-ch36", "mm7-ch16"];

const B = ["barash9-ch36"];

export const blockDetails: Record<string, BlockDetail> = {
  "block-interscalene": {
    position:
      "Supine, head turned away and raised slightly; reaching toward the same-side knee makes sternocleidomastoid stand out. Barash turns the head about 45° to find the landmarks; Morgan & Mikhail keep it at 30° or less for the ultrasound view.",
    probe:
      "High-frequency linear probe. Either start at the cricoid (C6) and slide from anteromedial to posterolateral into the interscalene groove, or find the plexus above the clavicle and trace it upward.",
    findOnScreen: [
      "Low in the neck: the subclavian artery with the plexus cluster above and lateral to it",
      "Anterior and middle scalene muscles",
      "Three (up to five) round hypoechoic roots or trunks stacked between them",
      "C8 and T1 lie deep and are often hard to see",
    ],
    needle:
      "22 G, 50 mm, insulated advised. In-plane from lateral to medial and slightly caudad, through the middle scalene, or out-of-plane from cranial; most adults need no more than 3 cm. Nerve stimulation can confirm the target.",
    localAnesthetic:
      "Test with a little D5W, then deposit among the roots so that fluid surrounds them. Barash gives 25–30 mL in small increments for the stimulation technique; see Volume for the lower ultrasound volumes and their phrenic effect.",
    sources: B,
  },
  "block-supraclavicular": {
    position:
      "Supine, head turned away (about 45° in Barash, about 30° in Morgan & Mikhail).",
    probe:
      "Linear or small curved probe in a coronal oblique plane just above the clavicle at its lateral end, moved medially until the subclavian artery is in the middle of the screen; rock it to bring the first rib into view.",
    findOnScreen: [
      "Subclavian artery: round, pulsatile (confirm with color Doppler)",
      "Plexus: a grape-like cluster above and lateral to the artery, about 1.5 cm deep",
      "First rib: bright line with a shadow, deep and medial to the artery",
      "Pleura beside the rib; aim the view so the rib covers it",
      "Subclavian vein may be seen",
    ],
    needle:
      "22 G, 50 mm or shorter, insulated advised; in-plane from lateral to medial just above the clavicle with a slight cephalad angle. Combining nerve stimulation with ultrasound helps avoid the pleura.",
    localAnesthetic:
      "Inject next to the plexus just lateral to the artery on top of the first rib; the plexus lifts away from the rib and artery.",
    sources: B,
  },
  "block-infraclavicular": {
    position:
      "Supine, head turned about 45° away; arm by the side with the hand on the abdomen, or abducted with the palm behind the head.",
    probe:
      "Parasagittal, just medial and inferior to the coracoid; linear, or a 4–7 MHz curved probe for larger patients.",
    findOnScreen: [
      "Pectoralis major (superficial) over pectoralis minor",
      "Axillary artery about 4–5 cm deep, with the axillary vein medial and caudad",
      "Lateral cord, usually the easiest to see",
      "Medial cord between artery and vein",
      "Posterior cord, which can hide in the artery's shadow",
    ],
    needle:
      "Single shot: 50–90 mm, 18–22 G insulated. Catheter: 90 mm, 17–20 G. In-plane, entering cephalad to the probe and advancing caudad and posteriorly at about 30° to the skin.",
    localAnesthetic:
      "Test with D5W, then 20–25 mL behind the artery next to the posterior cord; if the spread does not surround all cords, move the needle before giving more.",
    sources: B,
  },
  "block-axillary": {
    position:
      "Supine, arm abducted 70–80° and externally rotated, elbow flexed 90°.",
    probe:
      "High-frequency linear probe (nerves lie 1–2 cm deep) at the apex of the axilla, across the humerus at the level of the axillary pulse.",
    findOnScreen: [
      "Axillary artery in the centre, surrounded by the nerves",
      "Biceps and coracobrachialis on the lateral side",
      "Teres major and triceps on the medial side",
      "Median, ulnar and radial nerves: round or oval, mostly bright",
      "Musculocutaneous nerve between coracobrachialis and biceps",
    ],
    needle:
      "22 G, 50 mm, insulated. In-plane or out-of-plane; out-of-plane, enter 1–2 cm caudad to the probe at 30–45° to the skin.",
    localAnesthetic:
      "Test with D5W; a good injection rings each nerve and pushes it away from the needle tip. Partial, lopsided spread away from the nerve means the tip is outside the sheath.",
    sources: B,
  },
  "block-cervical-plexus": {
    position:
      "Mark the midpoint of the posterior border of sternocleidomastoid, where the external jugular vein crosses it.",
    probe:
      "Usually a landmark block; early studies found no added benefit from ultrasound, though it may help in emergencies.",
    findOnScreen: [
      "Posterior border of sternocleidomastoid at its midpoint",
      "External jugular vein crossing the muscle",
    ],
    needle:
      "Enter perpendicular to the skin at the mark, then redirect upward and downward along the border to reach the whole plexus.",
    localAnesthetic:
      "10–20 mL fanned along the posterior border, 4 cm above and below the midpoint (0.1–0.2 mL/kg in children).",
    sources: B,
  },
  "block-femoral": {
    position:
      "Supine with the femur turned slightly outward; a pillow under the hip helps.",
    probe:
      "Linear probe across the nerve at the inguinal crease, roughly parallel to it (10 MHz or higher in thin patients, 5–8 MHz if the vessels are over 4 cm deep). Keep the beam square to the nerve: a 10° tilt can make it look like the iliopsoas under it.",
    findOnScreen: [
      "Femoral artery: large, round and pulsatile (color Doppler helps), vein medial to it",
      "Femoral nerve about 1 cm lateral and deep to the artery, often triangular",
      "Fascia lata (superficial) and fascia iliaca (over the nerve, separating it from the artery)",
      "Iliopsoas muscle under the nerve",
    ],
    needle:
      "22 G, 50 mm, in-plane from lateral to medial at 30–45°, with the nerve at the medial edge of the screen, so the needle meets the nerve before the vessels.",
    localAnesthetic:
      "Test with D5W, then up to about 20 mL within the fascial space around the nerve, in increments with aspiration.",
    sources: B,
  },
  "block-fascia-iliaca": {
    position: "Supine with the femur turned slightly outward.",
    probe:
      "The femoral view at the inguinal crease (see the femoral block), with the needle entry 1–2 cm further lateral.",
    findOnScreen: [
      "Femoral artery and, lateral to it, the femoral nerve",
      "Fascia iliaca: the bright line over iliopsoas and the nerve",
      "Iliopsoas muscle",
    ],
    needle:
      "Enter 1–2 cm lateral to the femoral block site and advance from caudal to cephalad under the fascia iliaca. Without ultrasound, two pops (fascia lata, then fascia iliaca) about 5 cm lateral to the artery mark the plane.",
    localAnesthetic:
      "20–30 mL, given in increments with aspiration, spreading under the fascia iliaca.",
    sources: B,
  },
  "block-adductor-canal": {
    position:
      "Supine; lifting the straight leg 5–10 cm shows sartorius at the medial knee.",
    probe:
      "High-frequency linear probe across the mid-thigh, about 10–12 cm above and 3–4 cm medial to the middle of the patella; confirm the femoral artery with Doppler, then scan down to just before it passes through the adductor hiatus.",
    findOnScreen: [
      "Femoral artery about 2–3 cm deep (color Doppler)",
      "Sartorius: a lip-shaped muscle with bright borders directly over the artery",
      "Saphenous nerve between sartorius and the artery",
    ],
    needle:
      "22 G in-plane through sartorius, to deposit just under the muscle on the medial side of the artery.",
    localAnesthetic:
      "5–10 mL; a small fluid collection should appear on the medial side of the artery. The landmark technique uses 10 mL (for example lidocaine 1.5–2%).",
    sources: B,
  },
  "block-popliteal-sciatic": {
    position:
      "Lateral or prone with the knee slightly bent; prone, let the feet hang past the end of the table if nerve stimulation is used.",
    probe:
      "High-frequency linear probe across the popliteal crease, then scanned upward (usually 6–10 cm) to where the tibial and common peroneal nerves join.",
    findOnScreen: [
      "Popliteal artery and vein (color Doppler)",
      "Tibial nerve superficial and lateral to the vessels; common peroneal nerve most lateral",
      "Moving up, the two nerves converge into one large oval sciatic nerve",
      "Biceps femoris over the nerve higher in the thigh; femoral condyles deep at the crease",
    ],
    needle:
      "In-plane is common, especially for catheters: probe over the nerve at or just above the bifurcation, needle entering 3–4 cm from the probe. Out-of-plane works with a walk-down of shallow then steeper passes.",
    localAnesthetic:
      "Aim for a ring of fluid around the nerve, which may need medial and lateral injections; a single injection inside the common sheath at the bifurcation had higher success and faster onset than separate injections in one trial.",
    sources: B,
  },
  "block-sciatic-subgluteal": {
    position:
      "Semiprone (Sims) with hip and knee flexed and the foot on the lower knee; supine with the hip and knee flexed (held by an assistant) if a hip fracture makes turning painful.",
    probe:
      "Curved 2–5 MHz or linear 4–7 MHz probe centred midway between the ischial tuberosity and the greater trochanter; if the nerve is hard to find, trace it up from the popliteal fossa.",
    findOnScreen: [
      "Greater trochanter on the lateral side",
      "Ischial tuberosity on the medial side",
      "Sciatic nerve: bright and usually elliptical, under gluteus maximus",
      "Quadratus femoris under the nerve",
    ],
    needle:
      "In-plane from lateral to medial (or out-of-plane), at about 45° to the skin; 60–70° may be needed in obese patients.",
    localAnesthetic:
      "20–30 mL next to, not into, the nerve; fluid should collect around it within its sheath. If other leg blocks are added, use a lower concentration to stay under the toxic dose.",
    sources: B,
  },
  "block-ipack": {
    probe:
      "High-frequency linear probe across the medial thigh a few centimetres above the patella, showing the femur and, behind it, the popliteal vessels with Doppler.",
    findOnScreen: [
      "Vastus medialis over the curved bright line of the femoral shaft",
      "Popliteal artery and vein just behind the femur (Doppler)",
      "Sartorius and semimembranosus behind them",
    ],
    needle:
      "22 G in-plane, into the gap between the popliteal vessels and the femur.",
    localAnesthetic:
      "10–15 mL injected while slowly withdrawing between the artery and the posterior capsule; 10–15 mL of ropivacaine 0.25% is common, though the ideal dose and level are not settled. Spread deeper than the vessels can block the sciatic branches.",
    sources: B,
  },
  "block-ankle": {
    position:
      "Prone, or supine with hip and knee flexed so the foot rests flat (tibial and sural); supine with the leg straight (deep peroneal, saphenous).",
    probe:
      "Small linear (hockey-stick) probe across the nerve: tibial just behind and below the medial malleolus (or 3–5 cm higher), deep peroneal on the front of the ankle joint (or 3–5 cm higher). The sural, superficial peroneal and saphenous nerves are blocked by infiltration.",
    findOnScreen: [
      "Tibial: posterior tibial artery with the nerve behind and deep to it, honeycomb-like; vein in front of the artery",
      "Deep peroneal: anterior tibial artery with the small nerve just lateral, on the distal tibia",
      "Tendons on both sides of the deep peroneal nerve can look like it",
    ],
    needle:
      "36–50 mm. Tibial: out-of-plane from caudal or in-plane from anterior. Deep peroneal: out-of-plane from caudal, because tendons flank the nerve.",
    localAnesthetic:
      "About 5 mL per nerve: tibial 5 mL (or a 10 mL fan between artery, Achilles tendon and tibia if no paresthesia); deep peroneal 4–5 mL lateral to the nerve, away from the artery; sural 5 mL behind the lateral malleolus; saphenous 5 mL around the saphenous vein in front of the medial malleolus; superficial peroneal a subcutaneous ridge of 5–10 mL. No epinephrine.",
    sources: B,
  },
  "block-median": {
    position:
      "Arm beside the body, elbow slightly bent, hand free (wrist and distal forearm).",
    probe:
      "High-frequency linear probe across the nerve: at the elbow medial to the brachial artery, or in the forearm (find the ulnar nerve first; the median lies lateral to it).",
    findOnScreen: [
      "At the elbow: brachial artery with the honeycomb-like nerve medial to it, 1–2 cm deep",
      "Pronator teres and brachialis under them",
      "In the forearm: the oval nerve between the finger flexors, lateral to the ulnar nerve and artery",
    ],
    needle:
      "Short 22 G needle, in-plane or out-of-plane, approaching the side of the nerve without touching it.",
    localAnesthetic: "About 5 mL around the nerve after a small D5W test.",
    sources: B,
  },
  "block-ulnar": {
    probe:
      "High-frequency linear probe across the anterior forearm just above its middle; scan down until the nerve meets the ulnar artery, then back up slightly so the two are separate.",
    findOnScreen: [
      "Ulnar artery, about the size of the nerve, lateral to it",
      "Ulnar nerve: oval and honeycomb-like, over the ulna and flexor carpi ulnaris",
      "The median nerve may show at the lateral edge and look similar",
    ],
    needle:
      "Short (20–30 mm) needle, in-plane from medial to lateral with the nerve near the edge of the screen, to keep away from the artery.",
    localAnesthetic:
      "About 5 mL ringing the nerve; it may push the nerve off the artery. At the elbow use only 1–4 mL and never inject into the groove under pressure.",
    sources: B,
  },
  "block-radial": {
    position:
      "Supine, arm slightly abducted and turned out with the elbow straight.",
    probe:
      "Linear probe on the anterolateral arm just above the elbow; or find the nerve higher, in the spiral groove behind the humerus next to the deep brachial artery (arm turned in, hand on the abdomen), and follow it down.",
    findOnScreen: [
      "Humerus: smaller and nearly rectangular just above the elbow",
      "Radial nerve: oval and bright, between brachialis and brachioradialis",
      "Higher up: the nerve beside the small pulsatile deep brachial artery on the back of the humerus",
    ],
    needle:
      "30–50 mm, 22 G, in-plane or out-of-plane at the anterolateral elbow, about 2 cm or more above the joint before the nerve divides; touching bone means too deep.",
    localAnesthetic: "About 5 mL around the nerve after a small D5W test.",
    sources: B,
  },
  "block-stellate": {
    position: "Supine, neck extended and turned away.",
    probe:
      "Linear probe across the neck at the cricoid, moved laterally to the C6 transverse process (Chassaignac tubercle).",
    findOnScreen: [
      "C6 transverse process (Chassaignac tubercle)",
      "Carotid artery and internal jugular vein",
      "Longus colli on the front of the vertebra",
      "Prevertebral fascia over longus colli: the target lies in front of it, medial to the tubercle",
    ],
    needle:
      "4–5 cm, 22 G, in-plane from lateral to medial. Stay at C6: the vertebral artery can be hit at C7.",
    localAnesthetic:
      "After negative aspiration, 1 mL test dose (vertebral or subclavian artery, dural sleeve), then 4–5 mL more. A warm arm and Horner syndrome confirm the block.",
    sources: ["mm7-ch47"],
  },
  "block-genicular": {
    probe:
      "Linear probe in the long axis of the bone, scanned up and down to where the shaft meets the condyle, on the femur (lateral and medial) and the medial tibia.",
    findOnScreen: [
      "Bright cortex of the femur or tibia, with the shaft–condyle junction",
      "Genicular artery on the periosteum at that junction (color Doppler)",
      "Three sites: superolateral, superomedial, inferomedial",
    ],
    needle:
      "In-plane in the long-axis view, tip on the periosteum beside the artery; aspirate before each injection.",
    localAnesthetic:
      "5 mL at each site, 15 mL in total (bupivacaine 0.25% with epinephrine 1:400,000 in the trial). Leave out the inferolateral site (common peroneal nerve).",
    sources: ["eid-2023-genicular"],
  },
  "block-clavipectoral": {
    probe:
      "High-frequency linear probe on the front of the clavicle, on each side of the fracture or surgical site.",
    findOnScreen: [
      "Clavicle: bright curve with an acoustic shadow",
      "Clavipectoral fascia lying on the bone",
    ],
    needle:
      "In-plane from caudal to cephalad onto the top of the clavicle (22 G, 5 cm in the case series).",
    localAnesthetic:
      "10–15 mL on each side of the injury, between the fascia and the periosteum (for example ropivacaine 0.5%). Add a superficial cervical plexus block for the skin.",
    sources: ["kukreja-2020-clavipectoral"],
  },
  "block-common-peroneal": {
    probe:
      "Linear probe across the lateral knee, scanned from the level of the patella down to the fibular head.",
    findOnScreen: [
      "Fibular head: bright curve with a shadow",
      "Common peroneal nerve just posterior and lateral to it, superficial",
      "No major vessels at this level",
    ],
    needle: "In-plane, ending beside the nerve, not against it.",
    localAnesthetic:
      "Up to 10 mL around the nerve in the published case; low pressure, because the nerve lies on bone.",
    sources: ["kilicaslan-2014-peroneal"],
  },
  "block-erector-spinae": {
    probe:
      "Linear probe (curvilinear for larger patients) in a cranial-caudal orientation beside the spine at the chosen thoracic or lumbar level, slid laterally until the transverse process appears.",
    findOnScreen: [
      "Transverse processes: shallow, rectangular bony outlines with shadows",
      "Laminae (overlapping lines, more medial) and ribs (deeper smooth arcs) are the look-alikes",
      "Erector spinae muscle lying on the transverse process",
      "Pleura between the ribs at thoracic levels",
    ],
    needle:
      "In-plane from cranial or caudal to the transverse process, under the erector spinae. A saline bolus should open the plane and lift the muscle off the bone; if it resists, withdraw slightly while staying under the muscle.",
    localAnesthetic:
      "Ropivacaine 0.2–0.5%, 15–20 mL. The transverse process acts as a backstop, away from the neuraxis, large arteries and pleura.",
    sources: B,
  },
  "block-paravertebral": {
    position:
      "Lateral, sitting or prone; prone with a pillow under the abdomen to flex the spine.",
    probe:
      "A transverse midline view first, then a longitudinal probe (5–7 MHz curved; linear in thin adults and children) on the spinous processes, moved laterally.",
    findOnScreen: [
      "Spinous processes in the midline",
      "Laminae as overlapping lines",
      "Articular processes as a row of lumps",
      "Transverse processes further lateral (with ribs at thoracic levels)",
    ],
    localAnesthetic:
      "In adults the bone hides the spread, so the injection is seldom seen; in children under about 2–3 years it can be.",
    sources: B,
  },
  "block-pecs-serratus": {
    position: "Supine, arm slightly abducted.",
    probe:
      "PECS: linear probe below the clavicle in the deltopectoral groove; find the subclavian vessels and second rib, then slide down to the third and fourth ribs. Serratus: from the midclavicular line, slide down and out to the fourth and fifth ribs in the mid-axillary line.",
    findOnScreen: [
      "Pectoralis major over pectoralis minor (PECS)",
      "Serratus anterior: a thin band on the ribs",
      "Thoracoacromial artery branches between the pectoral muscles; keep the needle away",
      "Latissimus dorsi over serratus anterior, with the thoracodorsal artery (serratus view)",
      "Pleura between the rib shadows",
    ],
    needle:
      "In-plane, cephalad to caudad. Do the deeper plane first, because air in the shallow plane hides the deep one. PECS: between serratus and pectoralis minor, then withdraw to between the pectoral muscles. Serratus: above serratus (under latissimus) or below it on the rib, after negative aspiration.",
    localAnesthetic:
      "PECS: about 10 mL in each plane, commonly 15–20 mL of ropivacaine 0.2–0.25% in total (no agreed optimum). Serratus: ropivacaine 0.375%, 40 mL spread better than 20 mL in one study; superficial and deep injections gave similar analgesia.",
    sources: B,
  },
  "block-rectus-sheath": {
    position: "Supine.",
    probe:
      "Linear probe across the anterior abdominal wall, lateral to the planned incision.",
    findOnScreen: [
      "Linea alba between the two rectus muscles",
      "Rectus muscle over the posterior rectus sheath",
      "Peritoneum behind the sheath",
      "External oblique, internal oblique and transversus abdominis lateral to rectus",
      "The nerves themselves are too small to see",
    ],
    needle:
      "22 G, 50–100 mm, in-plane from lateral to medial, through the obliques to the lateral edge of rectus just above the posterior sheath; this avoids crossing the muscle belly and the inferior epigastric vessels.",
    localAnesthetic:
      "1–2 mL D5W to check the tip, then 10 mL per side (for example ropivacaine 0.5%; 0.2 mL/kg in children), spreading between rectus and the posterior sheath.",
    sources: B,
  },
  "block-ilioinguinal": {
    probe:
      "Small-footprint (hockey stick) 5–10 MHz probe, transverse, just medial and superior to the anterior superior iliac spine.",
    findOnScreen: [
      "Internal oblique and transversus abdominis, with the nerves in the plane between them",
      "Nerves: oval or boomerang shapes, dark with bright dots and a bright rim",
      "At the cranial position, the iliac bone (bright edge with a shadow below) and the thin external oblique on top; external oblique may not show further down",
    ],
    needle:
      "In-plane, medial to lateral toward the probe (preferred, keeps the needle away from the peritoneum); out-of-plane is possible.",
    localAnesthetic:
      "One or two injections depending on how many distinct nerves are seen; look for dark fluid spreading next to the nerves. Clearly seen nerves need less volume (see Volume).",
    sources: B,
  },
  "block-tap": {
    position: "Supine.",
    probe:
      "High-frequency linear probe across the midline on rectus, then slid laterally to the three muscle layers and settled above the iliac crest in the anterior axillary line.",
    findOnScreen: [
      "External oblique, internal oblique and transversus abdominis, separated by bright fascia",
      "Peritoneum: bright line under transversus abdominis",
      "Bowel moving in the peritoneal cavity below",
      "The nerves are usually too small to see; this is a plane block",
    ],
    needle:
      "22 G, 100 mm, in-plane from medial to lateral to lower the risk of entering the peritoneum, aiming for the plane between internal oblique and transversus abdominis; keep part of the peritoneal cavity in view.",
    localAnesthetic:
      "20–30 mL per side, within the toxic dose (for example bupivacaine 2 mg/kg or ropivacaine 3 mg/kg; a tenth of these volumes in children); it should spread under the internal oblique fascia, not into muscle. Use color Doppler to look for vessels.",
    sources: B,
  },
  "block-quadratus-lumborum": {
    probe:
      "Curvilinear probe across the mid-axillary line between costal margin and iliac crest (the TAP view), slid posteriorly above the crest until transversus abdominis tapers and quadratus lumborum appears.",
    findOnScreen: [
      'The "shamrock": psoas, quadratus lumborum and erector spinae as three leaves',
      "The transverse process as the stem",
      "Memory aid PQRST: Psoas, Quadratus lumborum, eRector spinae, Transverse process",
    ],
    needle:
      "In-plane (to avoid the kidney). Lateral (QL1): toward quadratus lumborum and the transversus aponeurosis, probe tilted caudad. Posterior (QL2): the fascial plane between quadratus lumborum and erector spinae, near the lumbar interfascial triangle. Avoid injecting into muscle.",
    localAnesthetic: "Typically 15–20 mL of ropivacaine 0.2–0.25%.",
    sources: B,
  },
};
