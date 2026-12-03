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
