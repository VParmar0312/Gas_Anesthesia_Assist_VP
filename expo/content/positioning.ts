import type { Entry } from "./catalog";

// J-K31: positioning injury checklist by position. Gas's own summary of Miller's Basics 8e ch 19, which quotes the
// ASA Practice Advisory for the Prevention of Perioperative Peripheral Neuropathies 2018 (Boxes 19.1–19.4). The
// advisory is not a standard; the chapter notes most nerve injuries happen despite correct positioning and padding.
export const positioningEntry: Entry = {
  id: "positioning",
  kind: "topic",
  title: "Positioning injuries: checklist by position",
  summary:
    "What to check in supine, lithotomy, lateral, prone, sitting and steep Trendelenburg robotic positions to avoid nerve, pressure and eye injury.",
  aliases: [
    "positioning",
    "nerve injury",
    "ulnar neuropathy",
    "brachial plexus injury",
    "peroneal nerve",
    "lithotomy",
    "lateral decubitus",
    "prone",
    "beach chair",
    "sitting position",
    "pressure injury",
    "axillary roll",
    "postoperative visual loss",
  ],
  sources: ["millers-basics8-ch19"],
  quick: [
    {
      title: "Every position",
      body: [
        "• Before: ask about neuropathy, diabetes, vascular disease, alcohol use, arthritis and habitus; men have more ulnar neuropathy. Note any deficit already there.",
        "• Aim for a position the patient could tolerate awake for the whole case; keep the spine and limbs neutral.",
        "• Pad bony prominences, lines and stopcocks, but not too tightly; keep equipment (C-arm, retractors) off the patient.",
        "• Recheck the position at intervals and record it; test limb nerve function in recovery.",
      ].join("\n"),
    },
    {
      title: "Supine",
      body: [
        "• Arm abduction under 90°, forearm supinated or neutral to keep pressure off the ulnar groove.",
        "• Tucked arms: palm to the hip, elbow padded, draw sheet tucked under the patient, not the mattress.",
        "• Avoid elbow flexion (ulnar nerve) and over-extension (median nerve); keep the blood pressure cuff above the antecubital fossa.",
        "• Steep Trendelenburg: no shoulder braces if possible; nonslip mattress; check for a cuff leak before extubation after a long head-down case.",
      ].join("\n"),
    },
    {
      title: "Lithotomy",
      body: [
        "• Raise and lower both legs together; legs about 30–45° from midline.",
        "• Pad the fibular head away from the stirrup (common peroneal nerve).",
        "• Arms on armrests away from the table hinge: fingers can be crushed when the foot section is raised.",
        "• Over 2 hours raises nerve injury risk; beyond several hours, lower the legs periodically (compartment syndrome).",
      ].join("\n"),
    },
    {
      title: "Lateral decubitus",
      body: [
        "• Axillary roll under the chest just caudal to the axilla, never in it; check the axilla with a beanbag too.",
        "• Neither arm abducted over 90°; dependent arm on a padded board in front.",
        "• Head neutral with extra support; dependent ear not folded; dependent eye free of pressure and checked often.",
        "• Dependent leg slightly flexed, pillow between the knees. An arterial line in the dependent arm can reveal axillary compression.",
      ].join("\n"),
    },
    {
      title: "Prone",
      body: [
        "• Tube, lines and catheter placed supine first; secure everything; neuromonitoring baselines before the turn if used.",
        "• Anesthesia leads the turn with head, neck and spine neutral; disconnect what you safely can.",
        "• Eyes and nose free of pressure, checked and recorded through the case; chest and knees are pressure points.",
        "• Bolsters clavicle to iliac crest, abdomen hanging free, breasts medial and genitalia clear; arms abducted under 90° where possible, elbows padded.",
      ].join("\n"),
    },
    {
      title: "Sitting or beach chair",
      body: [
        "• Head fixed; shoulders level; arms supported and padded; knees slightly flexed; feet padded.",
        "• At least two fingerbreadths between chin and sternum; no more neck flexion than the patient has awake.",
        "• Measure blood pressure at the level of the external auditory meatus (ear level).",
        "• Posterior fossa or cervical cases: screen for an intracardiac shunt (a known shunt rules out sitting); plan venous air detection (TEE or precordial Doppler) and a multiorifice central line.",
      ].join("\n"),
    },
    {
      title: "Robotic, steep head-down",
      body: [
        "• All lines and monitors in before docking; access is limited after.",
        "• A standard table must not move once the robot is docked; some centers power it off and unplug the remote.",
        "• Nonslip mattress and secure straps; test the full tilt before incision; watch neck stretch if braces are used.",
        "• Protect the face from instruments; expect airway pressures up to 50% higher; check for a cuff leak before extubation.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Nerves at risk",
      body: [
        "• Brachial plexus: abduction over 90°, head rotated to the side, asymmetric sternal retraction; the most common nerve injury in claims.",
        "• Ulnar: pressure in the ulnar groove and elbow flexion; claw hand, numb 4th and 5th fingers; 0.04–0.5%.",
        "• Radial: pressure in the spiral groove (wrist drop). Median: elbow over-extension, antecubital veins.",
        "• Common peroneal (foot drop) at the fibular head; sciatic with hip flexion or hamstring stretch; obturator with hip abduction over 30°; femoral with hip extension or flexion.",
      ].join("\n"),
    },
    {
      title: "Pressure, bite and eye injury",
      body: [
        "• Pressure injury: sacrum, heels and occiput supine; chest and knees prone; ischial tuberosities sitting; most found within 72 hours, mostly after cases over 3 hours.",
        "• Tubes and probes injure lips, tongue and nasal alae, more with hypotension or hypothermia.",
        "• Motor-evoked potentials cause tongue and lip bites (0.14%), even with bite blocks.",
        "• Corneal abrasion is the commonest eye injury: tape the lids early. Visual loss is up to 0.09% after prone spine surgery, mostly ischemic optic neuropathy.",
      ].join("\n"),
    },
    {
      title: "If a deficit appears",
      body: [
        "• Examine and record the sensory and motor deficit against the preoperative exam and the case events.",
        "• Neurology consultation; nerve studies in the first week and again after 4 weeks.",
        "• Sensory deficits are usually transient; neurapraxia recovers in 4–6 weeks, axonal injury (when it recovers) in 3–12 months; physical therapy meanwhile.",
      ].join("\n"),
    },
  ],
  related: ["preflight"],
};
