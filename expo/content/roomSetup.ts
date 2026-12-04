// M-02: room setup by case type. Each item restates the "room" section of an
// already-cited Jaffe case setup (the setup ids and sources are listed per
// case type), grouped MS MAIDS style. Nothing here adds a new clinical claim.
export type RoomGroup =
  | "Machine & monitors"
  | "Airway & suction"
  | "IV & fluids"
  | "Drugs"
  | "Special equipment";

export type CaseTypeRoom = {
  id: string;
  label: string;
  sources: string[];
  setups: string[];
  items: { group: RoomGroup; label: string }[];
};

export const roomGroups: RoomGroup[] = [
  "Machine & monitors",
  "Airway & suction",
  "IV & fluids",
  "Drugs",
  "Special equipment",
];

export const caseTypeRooms: CaseTypeRoom[] = [
  {
    id: "cardiac",
    label: "Cardiac (bypass)",
    sources: ["jaffe6-6.1"],
    setups: ["setup-cpb", "setup-cabg"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Arterial line, CVP or PA catheter, TEE, temperature, urine output; ABGs (inline on bypass)",
      },
      {
        group: "Drugs",
        label:
          "Heparin and protamine; antifibrinolytic (aminocaproic acid or tranexamic acid)",
      },
      {
        group: "Drugs",
        label:
          "Vasopressors, inotropes, pulmonary and coronary vasodilators drawn up or on pumps",
      },
      {
        group: "Special equipment",
        label: "Defibrillator and pacing available",
      },
    ],
  },
  {
    id: "neuro",
    label: "Neuro (craniotomy)",
    sources: ["jaffe6-1.1"],
    setups: ["setup-craniotomy-tumor", "setup-trauma-craniotomy"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Arterial line leveled at the head, CVP, urine output; precordial Doppler if head-up 30° or more or sitting",
      },
      {
        group: "Machine & monitors",
        label: "Evoked potential or EEG monitoring arranged when planned",
      },
      {
        group: "Airway & suction",
        label: "Reinforced or RAE tube, taped where the surgeon wants it",
      },
      {
        group: "IV & fluids",
        label:
          "Two 16–18 G IVs; type and screen or crossmatch; balanced salt, albumin 5% for volume, no glucose solutions",
      },
      {
        group: "Drugs",
        label:
          "Mannitol, furosemide, dexamethasone; labetalol, esmolol, clevidipine or SNP",
      },
    ],
  },
  {
    id: "obstetric",
    label: "Obstetric (cesarean)",
    sources: ["jaffe6-8.3"],
    setups: ["setup-cesarean"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Standard monitors and fetal heart rate monitor; arterial line for severe or labile hypertension or hemorrhage",
      },
      {
        group: "Airway & suction",
        label:
          "Difficult-airway cart with video laryngoscope, supraglottic airways and jet ventilation in or near the room",
      },
      {
        group: "IV & fluids",
        label:
          "IV 16–18 gauge; rapid infuser and blood warmer available; massive transfusion protocol for hemorrhage",
      },
      {
        group: "Drugs",
        label:
          "Phenylephrine infusion and boluses, ephedrine, atropine, epinephrine; oxytocin",
      },
    ],
  },
  {
    id: "pediatric",
    label: "Pediatric",
    sources: ["jaffe6-12.5"],
    setups: ["setup-pediatric-hernia", "setup-cdh-repair"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Pediatric circuit; standard monitors; glucose checks in premature infants and neonates",
      },
      {
        group: "Airway & suction",
        label:
          "Full range of tube sizes, blades and masks for the child's size",
      },
      {
        group: "IV & fluids",
        label:
          "IV 22–24 gauge; dextrose-containing maintenance for neonates; warmed fluids",
      },
      {
        group: "Drugs",
        label: "Atropine 0.02 mg/kg calculated for infants under 1 month",
      },
      {
        group: "Special equipment",
        label: "OR warmed to 75–80°F (24–27°C) with a forced-air warmer",
      },
    ],
  },
  {
    id: "thoracic",
    label: "Thoracic",
    sources: ["jaffe6-5.0"],
    setups: ["setup-lung-resection"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Arterial line, urinary catheter; CVP optional; TEE for borderline pneumonectomy",
      },
      {
        group: "Airway & suction",
        label:
          "Single-lumen tube 8.0 mm or larger for bronchoscopy, double-lumen tube or bronchial blocker, fiberoptic scope",
      },
      {
        group: "IV & fluids",
        label: "IV 18 gauge plus 14 or 16 gauge; blood available",
      },
      { group: "Drugs", label: "Ephedrine and phenylephrine ready" },
    ],
  },
  {
    id: "vascular",
    label: "Vascular (aortic)",
    sources: ["jaffe6-6.3"],
    setups: ["setup-thoracic-aortic-aneurysm", "setup-endovascular-aortic"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Arterial line site planned with the surgeon; ± central line; urinary catheter; TEE; temperature",
      },
      {
        group: "Machine & monitors",
        label:
          "Spinal cord monitoring and lumbar CSF drain when the cord is at risk",
      },
      {
        group: "IV & fluids",
        label:
          "Two large-bore IVs (14 gauge to 7 Fr); warmed fluids; crossmatched blood for open repair",
      },
      {
        group: "Drugs",
        label: "Nitroprusside or clevidipine, esmolol, NTG ready",
      },
      {
        group: "Special equipment",
        label:
          "Double-lumen tube or blocker for descending thoracic repair; underbody warming",
      },
    ],
  },
  {
    id: "trauma",
    label: "Trauma (hemorrhage)",
    sources: ["jaffe6-7.13"],
    setups: ["setup-damage-control-laparotomy"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Monitors on during transport; arterial line, CVP and TEE as needed without delaying surgery",
      },
      {
        group: "Airway & suction",
        label: "Difficult-airway kit (video laryngoscope, fiberscope, LMA)",
      },
      {
        group: "IV & fluids",
        label:
          "Two 14–16 G IVs or introducers above the diaphragm; fluid warmer and rapid infuser",
      },
      {
        group: "IV & fluids",
        label:
          "PRBC with FFP, platelets and cryoprecipitate available; autotransfusion if not contaminated",
      },
      {
        group: "Special equipment",
        label:
          "OR at 78–80°F, humidified gases, forced-air and circulating-water blankets",
      },
    ],
  },
  {
    id: "nora",
    label: "Out of the OR (NORA)",
    sources: ["jaffe6-13.1"],
    setups: ["setup-imaging-anesthesia", "setup-ect"],
    items: [
      {
        group: "Machine & monitors",
        label:
          "Primary and backup O₂ (piped plus a full E cylinder); standard monitors; scavenging for volatiles",
      },
      {
        group: "Airway & suction",
        label:
          "Reliable suction; self-inflating bag able to deliver at least 90% O₂",
      },
      {
        group: "Special equipment",
        label:
          "Emergency power outlets, light with flashlight backup, space to reach the patient",
      },
      {
        group: "Special equipment",
        label:
          "Emergency cart with defibrillator; skilled help and recovery care arranged",
      },
    ],
  },
];

export const caseTypeItemId = (type: string, index: number) =>
  `type-${type}-${index}`;

export function caseTypeItems(type: string) {
  const room = caseTypeRooms.find((r) => r.id === type);
  return room
    ? room.items.map((item, i) => ({ ...item, id: caseTypeItemId(type, i) }))
    : [];
}
