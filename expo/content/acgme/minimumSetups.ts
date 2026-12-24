/**
 * S-095: written by `npm run gen:minimum-setups`; do not edit. The case setups whose case counts toward each minimum
 * (scripts/minimumSetups.ts says how). tests/guidance-s095.test.ts fails while this is out of date.
 */
export const minimumSetups: Readonly<Record<string, readonly string[]>> = {
  "vaginal-delivery": [
    "setup-labor-epidural"
  ],
  "cesarean": [
    "setup-cesarean"
  ],
  "cardiac": [
    "setup-mitral-valve",
    "setup-cabg",
    "setup-opcab",
    "setup-avr",
    "setup-port-access-cabg",
    "setup-port-access-mitral",
    "setup-tricuspid-valve"
  ],
  "cardiac-cpb": [
    "setup-mitral-valve",
    "setup-cabg",
    "setup-avr",
    "setup-port-access-cabg",
    "setup-port-access-mitral",
    "setup-tricuspid-valve"
  ],
  "major-vessel": [
    "setup-endovascular-aortic",
    "setup-carotid-endarterectomy"
  ],
  "intrathoracic-noncardiac": [
    "setup-mediastinal-mass",
    "setup-vats",
    "setup-lung-resection",
    "setup-mediastinoscopy",
    "setup-ed-thoracotomy",
    "setup-esophagectomy"
  ],
  "intracerebral": [
    "setup-aneurysm-clipping",
    "setup-trauma-craniotomy",
    "setup-craniotomy-tumor",
    "setup-pediatric-avm",
    "setup-neurointerventional",
    "setup-stroke-thrombectomy"
  ]
};

/** S-240: those whose intracerebral case is an open one. */
export const openBrainSetups: readonly string[] = [
  "setup-aneurysm-clipping",
  "setup-trauma-craniotomy",
  "setup-craniotomy-tumor",
  "setup-pediatric-avm"
];
