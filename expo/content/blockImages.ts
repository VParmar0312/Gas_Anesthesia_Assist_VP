/**
 * H-03a, H-04, D-40: images for the regional block pages, from The POCUS Atlas (thepocusatlas.com, CC BY-NC 4.0,
 * licence checked on its /legal page on 3 Dec 2026). Paths are strings so tests can check them in Node; the app maps
 * them to bundled files in features/blockImageFiles.ts. Captions and structure lists are Gas's own words, written from
 * the labels on each image. Credits are generated from this list (content/imageCredits.ts).
 */
export const POCUS_ATLAS = "The POCUS Atlas (thepocusatlas.com)";

export interface BlockPhoto {
  file: string;
  title: string;
  caption: string;
}

export interface BlockScan {
  /** Unlabeled frame; when present, the page shows the labeled/unlabeled slider (H-04). */
  plain?: string;
  labeled: string;
  title: string;
  caption: string;
  /** Read aloud by VoiceOver and listed under the image: what to find on the screen. */
  structures: string[];
}

export interface BlockImageSet {
  blockId: string;
  /** Atlas page the images came from. */
  sourceUrl: string;
  area: BlockPhoto[];
  probe: BlockPhoto[];
  scans: BlockScan[];
}

const dir = "assets/images/regional/";
const p = (name: string) => `${dir}${name}.jpg`;

export const blockImages: BlockImageSet[] = [
  {
    blockId: "block-interscalene",
    sourceUrl: "https://www.thepocusatlas.com/brachial-plexus#interscalene",
    area: [
      {
        file: p("interscalene-area-anterior"),
        title: "Interscalene block: area of anesthesia, front",
        caption:
          "Shoulder and the outer arm into the hand, as shaded by the atlas; the ulnar side is usually spared (see Indications).",
      },
      {
        file: p("interscalene-area-posterior"),
        title: "Interscalene block: area of anesthesia, back",
        caption:
          "The same distribution from behind, over the shoulder and posterior arm.",
      },
    ],
    probe: [
      {
        file: p("interscalene-probe"),
        title: "Interscalene block: probe position",
        caption:
          "Linear probe across the side of the neck above the clavicle, head turned away.",
      },
    ],
    scans: [
      {
        plain: p("interscalene-us-plain"),
        labeled: p("interscalene-us-labeled"),
        title: "Interscalene block: ultrasound",
        caption:
          "Medial on the left of the screen. The roots stack between the anterior and middle scalene; the needle comes in-plane from lateral.",
        structures: [
          "Sternocleidomastoid",
          "Anterior scalene",
          "Middle scalene",
          "Brachial plexus roots between the scalenes",
          "Carotid artery",
          "Needle path from lateral",
        ],
      },
    ],
  },
  {
    blockId: "block-supraclavicular",
    sourceUrl: "https://www.thepocusatlas.com/brachial-plexus#supraclavicular",
    area: [
      {
        file: p("supraclavicular-area-anterior"),
        title: "Supraclavicular block: area of anesthesia, front",
        caption: "Shoulder cap, arm, forearm and hand, as shaded by the atlas.",
      },
      {
        file: p("supraclavicular-area-posterior"),
        title: "Supraclavicular block: area of anesthesia, back",
        caption: "The same distribution from behind.",
      },
    ],
    probe: [
      {
        file: p("supraclavicular-probe"),
        title: "Supraclavicular block: probe position",
        caption:
          "Linear probe just above and parallel to the clavicle, tilted toward the chest.",
      },
    ],
    scans: [
      {
        plain: p("supraclavicular-us-plain"),
        labeled: p("supraclavicular-us-labeled"),
        title: "Supraclavicular block: ultrasound",
        caption:
          "Medial on the left. The plexus sits lateral to the subclavian artery, above the first rib; pleura lies beside the rib.",
        structures: [
          "Subclavian artery",
          "Brachial plexus lateral to the artery",
          "First rib (bright line with shadow)",
          "Pleura",
          "Needle path from lateral",
        ],
      },
    ],
  },
  {
    blockId: "block-infraclavicular",
    sourceUrl: "https://www.thepocusatlas.com/brachial-plexus#infraclavicular",
    area: [
      {
        file: p("infraclavicular-area-anterior"),
        title: "Infraclavicular block: area of anesthesia, front",
        caption: "Upper arm, elbow, forearm and hand.",
      },
      {
        file: p("infraclavicular-area-posterior"),
        title: "Infraclavicular block: area of anesthesia, back",
        caption: "The same distribution from behind.",
      },
    ],
    probe: [
      {
        file: p("infraclavicular-probe"),
        title: "Infraclavicular block: probe position",
        caption:
          "Probe in the parasagittal plane below the clavicle, medial to the coracoid.",
      },
    ],
    scans: [
      {
        plain: p("infraclavicular-us-plain"),
        labeled: p("infraclavicular-us-labeled"),
        title: "Infraclavicular block: ultrasound",
        caption:
          "Caudal on the left, cranial on the right. The cords surround the axillary artery deep to pectoralis minor; the needle comes from cranial.",
        structures: [
          "Pectoralis major",
          "Pectoralis minor",
          "Axillary artery",
          "Axillary vein",
          "Lateral, posterior and medial cords around the artery",
          "Serratus anterior",
          "Needle path from cranial",
        ],
      },
    ],
  },
  {
    blockId: "block-adductor-canal",
    sourceUrl: "https://www.thepocusatlas.com/adductor",
    area: [
      {
        file: p("adductor-area"),
        title: "Adductor canal (saphenous) block: area of anesthesia",
        caption: "Medial knee, leg and ankle (saphenous nerve).",
      },
    ],
    probe: [
      {
        file: p("adductor-probe"),
        title: "Adductor canal block: probe and needle position",
        caption:
          "Linear probe across the medial thigh above the knee, leg turned out; needle in-plane.",
      },
    ],
    scans: [
      {
        labeled: p("adductor-us-proximal-labeled"),
        title: "Adductor canal block: ultrasound, mid thigh",
        caption:
          "The saphenous nerve lies beside the femoral artery, deep to sartorius.",
        structures: [
          "Sartorius",
          "Femoral artery",
          "Saphenous nerve beside the artery",
          "Vastus medialis",
        ],
      },
      {
        labeled: p("adductor-us-distal-labeled"),
        title: "Adductor canal block: ultrasound, distal thigh",
        caption:
          "Nearer the knee the artery dives toward the adductor hiatus; the nerve stays under sartorius.",
        structures: [
          "Sartorius",
          "Femoral artery",
          "Saphenous nerve",
          "Vastus medialis",
          "Adductor muscles",
        ],
      },
    ],
  },
  {
    blockId: "block-fascia-iliaca",
    sourceUrl: "https://www.thepocusatlas.com/lower-extremity-blocks#fem",
    area: [
      {
        file: p("fascia-iliaca-area"),
        title: "Fascia iliaca block: area of anesthesia",
        caption:
          "Anterior and lateral thigh, with the medial leg through the saphenous branch.",
      },
    ],
    probe: [
      {
        file: p("fascia-iliaca-probe"),
        title: "Fascia iliaca block: probe position",
        caption:
          "Linear probe at the inguinal crease, over the femoral vessels and iliacus.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-peng",
    sourceUrl: "https://www.thepocusatlas.com/peng",
    area: [
      {
        file: p("peng-area"),
        title: "PENG block: area covered",
        caption: "Anterior hip, as shaded by the atlas.",
      },
    ],
    probe: [
      {
        file: p("peng-probe"),
        title: "PENG block: probe and needle position",
        caption:
          "Probe over the anterior inferior iliac spine, angled along the pubic ramus; needle in-plane from lateral.",
      },
      {
        file: p("peng-xray-landmarks"),
        title: "PENG block: bony landmarks on x-ray",
        caption:
          "Where the probe lies over the anterior inferior iliac spine and the iliopubic eminence.",
      },
    ],
    scans: [
      {
        labeled: p("peng-us-labeled"),
        title: "PENG block: ultrasound",
        caption:
          "The psoas tendon lies in the groove between the anterior inferior iliac spine and the iliopubic eminence; the target is under the tendon, on bone.",
        structures: [
          "Iliopsoas muscle",
          "Psoas tendon",
          "Anterior inferior iliac spine (AIIS)",
          "Iliopubic eminence (IPE)",
          "Femoral artery",
        ],
      },
      {
        labeled: p("peng-us-needle"),
        title: "PENG block: needle track and target",
        caption:
          "Needle in-plane from lateral to bone beneath the psoas tendon.",
        structures: [
          "Needle track from lateral",
          "Injection point under the psoas tendon, on the pubic ramus",
        ],
      },
    ],
  },
  {
    blockId: "block-popliteal-sciatic",
    sourceUrl: "https://www.thepocusatlas.com/lower-extremity-blocks#popliteal",
    area: [
      {
        file: p("popliteal-area-posterior"),
        title: "Popliteal sciatic block: area of anesthesia, back",
        caption: "Leg below the knee except the medial strip (saphenous).",
      },
      {
        file: p("popliteal-area-anterior"),
        title: "Popliteal sciatic block: area of anesthesia, front",
        caption: "Lateral leg and foot from the front.",
      },
    ],
    probe: [
      {
        file: p("popliteal-probe"),
        title: "Popliteal sciatic block: probe position",
        caption:
          "Linear probe across the back of the thigh above the popliteal crease.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-pecs-serratus",
    sourceUrl: "https://www.thepocusatlas.com/thoracoabdominal-blocks#Serratus",
    area: [
      {
        file: p("serratus-area-anterior"),
        title: "Serratus anterior block: area of anesthesia, front",
        caption: "Lateral and anterior chest wall.",
      },
      {
        file: p("serratus-area-posterior"),
        title: "Serratus anterior block: area of anesthesia, back",
        caption: "Lateral chest wall from behind.",
      },
    ],
    probe: [
      {
        file: p("serratus-probe"),
        title: "Serratus anterior block: probe position",
        caption: "Probe over the ribs in the mid-axillary line, arm raised.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-erector-spinae",
    sourceUrl:
      "https://www.thepocusatlas.com/thoracoabdominal-blocks#ErectorSpinae",
    area: [
      {
        file: p("esp-area-anterior"),
        title: "Thoracic erector spinae plane block: area, front",
        caption: "Hemithorax at the levels reached by the spread.",
      },
      {
        file: p("esp-area-posterior"),
        title: "Thoracic erector spinae plane block: area, back",
        caption: "Posterior chest wall at those levels.",
      },
      {
        file: p("esp-lumbar-area"),
        title: "Lumbar erector spinae plane block: area",
        caption:
          "Flank and lower back (https://www.thepocusatlas.com/lumbar-esp).",
      },
    ],
    probe: [
      {
        file: p("esp-probe"),
        title: "Thoracic erector spinae plane block: probe position",
        caption:
          "Probe parasagittal beside the spine, over the transverse processes.",
      },
      {
        file: p("esp-lumbar-probe"),
        title: "Lumbar erector spinae plane block: probe and needle",
        caption:
          "Probe parasagittal over the lumbar transverse processes; steep in-plane needle.",
      },
    ],
    scans: [
      {
        labeled: p("esp-lumbar-us-labeled"),
        title: "Lumbar erector spinae plane block: ultrasound",
        caption:
          "Moving laterally from the spinous process, the transverse process is the last, deepest bony shadow; inject on it, under the muscle.",
        structures: [
          "Erector spinae muscle",
          "Transverse process (TP)",
          "Target: on the transverse process, deep to the muscle",
        ],
      },
    ],
  },
  {
    blockId: "block-tap",
    sourceUrl: "https://www.thepocusatlas.com/tap",
    area: [
      {
        file: p("tap-area"),
        title: "TAP block: area of anesthesia",
        caption: "Lateral lower abdominal wall on the injected side.",
      },
    ],
    probe: [
      {
        file: p("tap-probe"),
        title: "TAP block: probe and needle position",
        caption:
          "Probe in the mid-axillary line between the costal margin and the iliac crest; needle in-plane.",
      },
    ],
    scans: [
      {
        labeled: p("tap-us-labeled"),
        title: "TAP block: ultrasound",
        caption:
          "Three muscle layers; the target is the plane between internal oblique and transversus abdominis.",
        structures: [
          "Subcutaneous fat",
          "External oblique",
          "Internal oblique",
          "Transversus abdominis",
          "Target plane between internal oblique and transversus",
          "Needle track",
        ],
      },
    ],
  },
  {
    blockId: "block-cervical-plexus",
    sourceUrl:
      "https://www.thepocusatlas.com/superficial-cervical-plexus#SuperficialCervicalPlexus",
    area: [
      {
        file: p("cervical-plexus-area"),
        title: "Superficial cervical plexus block: area of anesthesia",
        caption: "Side of the neck, ear and the cape over the shoulder.",
      },
    ],
    probe: [
      {
        file: p("cervical-plexus-probe"),
        title: "Superficial cervical plexus block: probe position",
        caption:
          "Linear probe across the posterior border of sternocleidomastoid at about its midpoint.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-median",
    sourceUrl: "https://www.thepocusatlas.com/forearm-blocks#median",
    area: [
      {
        file: p("median-area-palmar"),
        title: "Median nerve block: area of anesthesia, palm",
        caption: "Lateral palm and the palmar thumb to half the ring finger.",
      },
      {
        file: p("median-area-dorsal"),
        title: "Median nerve block: area of anesthesia, back of hand",
        caption: "Fingertips of the same fingers on the dorsal side.",
      },
    ],
    probe: [
      {
        file: p("median-probe"),
        title: "Median nerve block: probe position",
        caption: "Linear probe across the palmar mid-forearm.",
      },
    ],
    scans: [
      {
        plain: p("median-us-plain"),
        labeled: p("median-us-labeled"),
        title: "Median nerve block: ultrasound, mid-forearm",
        caption:
          "Ulnar side on the left. The nerve lies in the plane between the two finger flexors; the needle comes in-plane from the ulnar side.",
        structures: [
          "Flexor digitorum superficialis",
          "Flexor digitorum profundus",
          "Median nerve in the plane between them",
          "Radial artery",
          "Needle path from the ulnar side",
        ],
      },
    ],
  },
  {
    blockId: "block-radial",
    sourceUrl: "https://www.thepocusatlas.com/forearm-blocks#radial",
    area: [
      {
        file: p("radial-area"),
        title: "Radial nerve block: area of anesthesia",
        caption:
          "Dorsal radial hand and the backs of the thumb to half the ring finger.",
      },
    ],
    probe: [
      {
        file: p("radial-elbow-probe"),
        title: "Radial nerve block above the elbow: probe position",
        caption: "Probe across the anterolateral arm just above the elbow.",
      },
      {
        file: p("radial-forearm-probe"),
        title: "Radial nerve block in the forearm: probe position",
        caption: "Probe across the radial side of the forearm.",
      },
    ],
    scans: [
      {
        plain: p("radial-elbow-us-plain"),
        labeled: p("radial-elbow-us-labeled"),
        title: "Radial nerve block: ultrasound above the elbow",
        caption:
          "Anterior on the left. The nerve sits between brachialis and brachioradialis on the humerus; the needle comes from posterior in this frame.",
        structures: [
          "Brachialis",
          "Brachioradialis",
          "Radial nerve between them",
          "Humerus (bright curve with shadow)",
          "Needle path",
        ],
      },
      {
        plain: p("radial-forearm-us-plain"),
        labeled: p("radial-forearm-us-labeled"),
        title: "Radial nerve block: ultrasound, forearm",
        caption:
          "Radial side on the left. The superficial branch runs under brachioradialis next to the radial artery, over the radius.",
        structures: [
          "Brachioradialis",
          "Superficial radial nerve",
          "Radial artery beside it",
          "Radius",
          "Needle path",
        ],
      },
    ],
  },
  {
    blockId: "block-ulnar",
    sourceUrl: "https://www.thepocusatlas.com/forearm-blocks#ulnar",
    area: [
      {
        file: p("ulnar-area-palmar"),
        title: "Ulnar nerve block: area of anesthesia, palm",
        caption: "Medial palm, little finger and half the ring finger.",
      },
      {
        file: p("ulnar-area-dorsal"),
        title: "Ulnar nerve block: area of anesthesia, back of hand",
        caption: "Medial back of the hand and the same fingers.",
      },
    ],
    probe: [
      {
        file: p("ulnar-forearm-probe"),
        title: "Ulnar nerve block: probe position, forearm",
        caption:
          "Probe across the anteromedial forearm, above where the nerve meets the ulnar artery.",
      },
      {
        file: p("ulnar-wrist-probe"),
        title: "Ulnar nerve block: probe position, arm turned",
        caption: "Arm turned to reach the medial forearm.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-sciatic-subgluteal",
    sourceUrl: "https://www.thepocusatlas.com/lower-extremity-blocks",
    area: [
      {
        file: p("sciatic-subgluteal-area"),
        title: "Subgluteal sciatic block: area of anesthesia",
        caption:
          "Back of the thigh and knee and the leg below the knee except the medial strip, as shaded by the atlas.",
      },
    ],
    probe: [
      {
        file: p("sciatic-subgluteal-position"),
        title: "Subgluteal sciatic block: position and probe",
        caption:
          "Lateral with the operative side up; probe across the buttock between the ischial tuberosity and the greater trochanter.",
      },
    ],
    scans: [
      {
        labeled: p("sciatic-subgluteal-us-labeled"),
        title: "Subgluteal sciatic block: ultrasound",
        caption:
          "Medial on the left. The nerve lies under gluteus maximus, on quadratus femoris, between the two bony landmarks.",
        structures: [
          "Gluteus maximus",
          "Sciatic nerve",
          "Quadratus femoris",
          "Ischial tuberosity (medial)",
          "Greater trochanter (lateral)",
        ],
      },
    ],
  },
  {
    blockId: "block-ankle",
    sourceUrl: "https://www.thepocusatlas.com/lower-extremity-blocks#tibial",
    area: [
      {
        file: p("ankle-tibial-area"),
        title: "Posterior tibial nerve block: area of anesthesia",
        caption: "Heel and sole (the tibial nerve part of the ankle block).",
      },
    ],
    probe: [
      {
        file: p("ankle-tibial-probe"),
        title: "Posterior tibial nerve block: probe position",
        caption: "Probe behind the medial malleolus, leg turned out.",
      },
    ],
    scans: [],
  },
  {
    blockId: "block-stellate",
    sourceUrl: "https://www.thepocusatlas.com/stellate",
    area: [
      {
        file: p("stellate-area"),
        title: "Stellate ganglion block: area of effect",
        caption:
          "Same-side head, neck and arm sympathetic supply, as drawn by the atlas.",
      },
    ],
    probe: [
      {
        file: p("stellate-probe"),
        title: "Stellate ganglion block: probe position",
        caption:
          "Linear probe across the side of the neck at the level of the cricoid, head turned away.",
      },
    ],
    scans: [
      {
        labeled: p("stellate-us-labeled"),
        title: "Stellate ganglion block: ultrasound at C6",
        caption:
          "Medial on the right. The target lies in front of longus colli, under the carotid artery, at the C6 level.",
        structures: [
          "Sternocleidomastoid",
          "Anterior scalene",
          "Internal jugular vein",
          "Carotid artery",
          "Thyroid",
          "Longus colli",
          "C6 transverse process",
          "Stellate ganglion target in front of longus colli",
        ],
      },
      {
        labeled: p("stellate-us-needle"),
        title: "Stellate ganglion block: needle track",
        caption:
          "Needle in-plane from lateral, passing behind the internal jugular vein and carotid to the front of longus colli.",
        structures: [
          "Needle track from lateral",
          "Target on longus colli under the carotid",
        ],
      },
    ],
  },
  {
    blockId: "block-clavipectoral",
    sourceUrl: "https://www.thepocusatlas.com/clavipectoral",
    area: [
      {
        file: p("clavipectoral-area"),
        title: "Clavipectoral block: area covered",
        caption: "The clavicle, as shaded by the atlas.",
      },
    ],
    probe: [
      {
        file: p("clavipectoral-probe"),
        title: "Clavipectoral block: probe and needle position",
        caption:
          "Probe on the front of the clavicle; needle in-plane from below.",
      },
    ],
    scans: [
      {
        labeled: p("clavipectoral-us-labeled"),
        title: "Clavipectoral block: ultrasound",
        caption:
          "The clavicle is the bright curve with a shadow; the target is the top of the bone under its fascia.",
        structures: [
          "Clavicle (bright curve with shadow)",
          "Pectoralis major",
          "Subclavius",
          "Target on top of the clavicle",
        ],
      },
      {
        labeled: p("clavipectoral-us-target"),
        title: "Clavipectoral block: where the drug goes",
        caption:
          "Local anesthetic is placed on the bone, lifting the fascia off the periosteum.",
        structures: ["Clavicle", "Injection point on the periosteum"],
      },
    ],
  },
  {
    blockId: "block-genicular",
    sourceUrl: "https://www.thepocusatlas.com/genicular",
    area: [
      {
        file: p("genicular-area"),
        title: "Genicular nerve block: area covered",
        caption: "Front of the knee, as shaded by the atlas.",
      },
      {
        file: p("genicular-sites"),
        title: "Genicular nerve block: the three sites",
        caption:
          "Superolateral and superomedial on the femur, inferomedial on the tibia.",
      },
    ],
    probe: [
      {
        file: p("genicular-probe"),
        title: "Genicular nerve block: probe and needle position",
        caption: "Probe along the bone on the medial knee; needle in-plane.",
      },
    ],
    scans: [
      {
        labeled: p("genicular-us-femoral"),
        title: "Genicular nerve block: femoral site",
        caption:
          "Probe in the long axis of the femur; the target is where the shaft meets the condyle.",
        structures: [
          "Femoral metaphysis",
          "Junction of shaft and condyle",
          "Cranial and caudal ends of the probe",
        ],
      },
      {
        labeled: p("genicular-us-tibial"),
        title: "Genicular nerve block: tibial site",
        caption: "Probe in the long axis of the tibia below the joint.",
        structures: ["Tibial metaphysis", "Junction of shaft and condyle"],
      },
      {
        labeled: p("genicular-us-needle"),
        title: "Genicular nerve block: needle to bone",
        caption: "Needle in-plane to the periosteum at the tibial site.",
        structures: ["Needle track", "Injection on the periosteum"],
      },
    ],
  },
  {
    blockId: "block-common-peroneal",
    sourceUrl: "https://www.thepocusatlas.com/lower-extremity-blocks#peroneal",
    area: [
      {
        file: p("peroneal-area"),
        title: "Common peroneal block: area of anesthesia",
        caption: "Lateral leg and dorsum of the foot, as shaded by the atlas.",
      },
    ],
    probe: [
      {
        file: p("peroneal-probe"),
        title: "Common peroneal block: probe position",
        caption: "Probe across the lateral knee just below the fibular head.",
      },
    ],
    scans: [],
  },
];

/** Every bundled file named in blockImages, with where it is used, for credits and tests. */
export const blockImageFiles = blockImages.flatMap((set) =>
  [
    ...set.area.map((a) => ({ file: a.file, title: a.title })),
    ...set.probe.map((a) => ({ file: a.file, title: a.title })),
    ...set.scans.flatMap((s) => [
      ...(s.plain ? [{ file: s.plain, title: `${s.title}, unlabeled` }] : []),
      { file: s.labeled, title: `${s.title}, labeled` },
    ]),
  ].map((x) => ({ ...x, blockId: set.blockId, sourceUrl: set.sourceUrl })),
);

export const imagesForBlock = (id: string) =>
  blockImages.find((b) => b.blockId === id);
