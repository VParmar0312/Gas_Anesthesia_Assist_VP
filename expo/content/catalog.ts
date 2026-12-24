import { buildCheatSheets, cheatSheetEntry } from "./cheatSheets";
import { cabgStepsEntry } from "./cabgSteps";
import { positioningEntry } from "./positioning";
import { pacuEntry } from "./pacu";
import { temperatureEntry } from "./temperature";
import { antibioticProphylaxisEntry } from "./antibioticProphylaxis";
import { pediatricAirwayEntry } from "./pediatricAirway";
import { adultAirwayEntry } from "./adultAirway";
import { electrolyteDisordersEntry } from "./electrolyteDisorders";
import { airwayPlanEntry } from "./airwayPlan";
import { neuraxialGuideEntry } from "./neuraxialGuide";
import { labEntries } from "./labs";
import { pendingTopics } from "./pending";
import { blockEntries } from "./regional";
import { setupEntries } from "./setupEntries";
import {
  appstoreDrugEntries,
  appstoreToolEntries,
  localAnestheticEntry,
  anticoagulantEntry,
  agentKey,
} from "./appstore/library";
import { drugReferences } from "./drugs";
export type ContentKind =
  "procedure" | "drug" | "topic" | "crisis" | "tool" | "lab";
export interface Section {
  title: string;
  body: string;
}
export interface Entry {
  id: string;
  kind: ContentKind;
  title: string;
  summary: string;
  aliases: string[];
  sources: string[];
  quick: Section[];
  learn: Section[];
  related: string[];
}
/**
 * M-06 (owner feedback, 6 Dec 2026): the six September procedure cards held generic prompts ("Clarify urgency, airway
 * concerns…") beside the specific Jaffe setups. Their ids now open the matching setup page (app/library/[id].tsx).
 */
export const procedureRedirects: Record<string, string> = {
  "lap-chole": "setup-lap-chole",
  hip: "setup-total-hip-arthroplasty",
  cesarean: "setup-cesarean",
  robotic: "setup-robotic-prostatectomy",
  craniotomy: "setup-awake-craniotomy",
  thoracic: "setup-vats",
};
export const toolsCatalog: Entry[] = [
  [
    "body",
    "Body size",
    "BMI, predicted weight, lean body weight and BSA",
    ["pbw", "lbw"],
  ],
  ["infusion", "Infusion conversion", "Converts mcg/kg/min to mL/hour and back", []],
  [
    "drip",
    "Vasoactive drip builder",
    "Standard mixes or your own; converts a dose to mL/hour",
    ["gas-v1"],
  ],
  [
    "dilution",
    "Concentration & dilution",
    "Percent to mg/mL and stock dilution",
    [],
  ],
  [
    "blood",
    "Allowable blood loss",
    "Explicit EBV and hematocrit assumptions",
    ["barash9-ch17", "mm7-ch51"],
  ],
  [
    "lidocaine",
    "Lidocaine label ceiling",
    "Normal healthy adults; capped single-dose label values",
    ["lidocaine"],
  ],
  [
    "hemodynamics",
    "Hemodynamic arithmetic",
    "MAP, cardiac index, SVR and PVR",
    ["mm7-ch5", "mm7-ch20"],
  ],
  [
    "adult-ett",
    "Adult tracheal tube size and depth",
    "Internal diameter and depth at the teeth by sex",
    ["barash9-ch28", "mm7-ch19"],
  ],
  [
    "qtc",
    "QTc (rate-corrected QT)",
    "Fridericia, Framingham, Bazett, Hodges and Rautaharju against 450 / 470 ms",
    ["vandenberk-2016-qtc"],
  ],
  [
    "block-by-surgery",
    "Block selection by surgery",
    "Operation to candidate blocks, each with its reason",
    ["mm7-ch46", "dipietro-2025-peng", "dsouza-2021-ipack"],
  ],
  [
    "block-checklist",
    "Pre-block checklist and block note",
    "Consent, side, monitors, drugs, dose, observation; a note with no patient details",
    ["barash9-ch36", "mm7-ch46"],
  ],
  [
    "fresh-gas",
    "Fresh gas flow and carbon footprint",
    "Agent, flow and time to driving miles and kg CO₂e; low-flow O₂ setting",
    ["millers-basics8-ch49"],
  ],
  [
    "gastric-antrum",
    "Gastric antrum cross-sectional area",
    "Antral area from two diameters (right lateral decubitus)",
    ["millers-basics8-ch21"],
  ],
  [
    "block-compare",
    "Compare and combine blocks",
    "Regions covered together, gaps a second block closes, gaps that stay open",
    ["mm7-ch46", "barash9-ch36"],
  ],
  [
    "teg-liver",
    "TEG-guided therapy in liver transplantation",
    "R, MA, α and lysis time against Jaffe's Table 7.12-3 thresholds",
    ["jaffe6-7.12"],
  ],
  [
    "mtp-tally",
    "Massive transfusion tally",
    "Plasma : RBC ratio, the 10-unit mark and the citrate rate",
    ["barash9-ch17", "mm7-ch51"],
  ],
  [
    "dasi",
    "Functional capacity (DASI)",
    "Twelve questions to a score out of 58.2 and a METs band",
    ["millers-basics8-ch13", "barash9-ch23-mets"],
  ],
  [
    "ariscat",
    "Postoperative pulmonary complications (ARISCAT)",
    "Seven factors to points and a risk band",
    ["canet-ariscat", "gupta-2020-ppc", "chikkala-2025-ariscat"],
  ],
  [
    "aldrete",
    "PACU discharge: modified Aldrete score",
    "Five recovery items to a score out of 10; 9 or more meets the discharge score",
    ["millers-basics8-ch39", "barash9-ch54"],
    [
      "Aldrete",
      "PACU discharge",
      "recovery score",
      "post anesthesia recovery score",
    ],
  ],
  [
    "pads",
    "Home readiness: PADS",
    "Postanesthesia Discharge Scoring System: five items to a score out of 10 for release home",
    ["millers-basics8-ch39", "barash9-ch54"],
    [
      "PADS",
      "PADSS",
      "home readiness",
      "ambulatory discharge",
      "same-day discharge",
    ],
  ],
  [
    "fire-risk",
    "Operating room fire risk",
    "Four time-out questions, the delivered oxygen of an air and oxygen blend, and prevention steps",
    ["barash9-ch5"],
    [
      "OR fire",
      "surgical fire",
      "fire triad",
      "airway fire",
      "oxygen under drapes",
    ],
  ],
  [
    "airway-assessment",
    "Airway assessment before induction",
    "Difficult intubation score, difficult mask ventilation factors and findings that make videolaryngoscopy harder",
    ["barash9-ch28"],
    [
      "airway exam",
      "Mallampati",
      "difficult intubation",
      "difficult mask ventilation",
      "thyromental distance",
    ],
  ],
  [
    "periscope",
    "Postoperative respiratory failure (PERISCOPE)",
    "Seven factors to points and a risk band",
    ["millers-basics8-ch13"],
  ],
  [
    "opioid-convert",
    "Opioid conversion",
    "Drug and route to drug and route, with the cross-tolerance reduction",
    ["barash9-ch55", "cdc-opioid-2022"],
  ],
  [
    "labor-epidural",
    "Labor epidural pump",
    "Basal, PIEB and PCEA to mL, mg and mcg per hour",
    ["chestnut6-ch23"],
  ],
  [
    "neuraxial-dose",
    "Neuraxial dose contents",
    "mg, epinephrine mcg and opioid mcg in a dose",
    ["chestnut6-ch23", "chestnut6-ch26"],
  ],
  [
    "lung-protective",
    "Tidal volume by PBW; driving pressure",
    "mL/kg of predicted weight, plateau − PEEP, compliance",
    ["pbw", "mm7-ch58", "amato-dp"],
  ],
  [
    "ventilation",
    "Ventilation arithmetic",
    "Minute ventilation and P/F ratio",
    [],
  ],
  [
    "fluid",
    "4–2–1 arithmetic",
    "Educational maintenance formula; no NPO replacement",
    ["mm7-ch51"],
  ],
  [
    "alveolar-gas",
    "Alveolar gas and A–a gradient",
    "PAO2 from barometric pressure, FiO2, PaCO2 and RQ; A–a gradient; a/A ratio",
    ["mm7-ch23", "barash9-app1"],
  ],
  [
    "oxygen",
    "Oxygen content and delivery",
    "CaO2 and DO2, with the textbook's constants shown",
    ["mm7-ch23", "barash9-app1"],
  ],
  [
    "shunt",
    "Shunt fraction (venous admixture)",
    "Qs/Qt from end-capillary, arterial and mixed venous contents",
    ["mm7-ch23", "barash9-app1"],
  ],
  [
    "dose-volume",
    "Dose to volume",
    "mg at a stated mg/mL; percent to mg/mL",
    [],
  ],
  [
    "local-max",
    "Local anesthetic maximum by product",
    "mg/kg and the absolute mg cap, both shown; the lower used",
    ["mm7-ch16", "barash9-ch22"],
  ],
  [
    "corrected-sodium",
    "Sodium corrected for glucose",
    "1.6 mEq/L per 100 mg/dL above your reference glucose",
    ["mm7-ch35"],
  ],
  [
    "corrected-calcium",
    "Calcium corrected for albumin",
    "0.8 to 1.0 mg/dL per g/dL below your reference albumin",
    ["mm7-ch49"],
  ],
  [
    "mac-age",
    "Age-adjusted MAC",
    "About 6% lower per decade of age",
    ["mm7-ch8"],
  ],
  [
    "cylinder",
    "Oxygen cylinder time",
    "Liters left and minutes at a flow, from the label's capacity",
    ["mm7-ch2"],
  ],
  [
    "stop-bang",
    "STOP-Bang",
    "Obstructive sleep apnea screening; every question answered",
    ["stop"],
  ],
  [
    "burns",
    "Burn fluid arithmetic",
    "Parkland or modified Brooke, from the time of injury",
    ["mm7-ch39"],
  ],
  [
    "rcri",
    "Revised Cardiac Risk Index",
    "Six factors; published complication rates",
    ["lee-rcri", "mm7-ch21"],
  ],
  [
    "apfel",
    "Apfel PONV risk",
    "Four factors; risk and prophylaxis level",
    ["mm7-ch17", "barash9-ch23"],
  ],
  [
    "crcl",
    "Creatinine clearance (Cockcroft-Gault)",
    "Age, lean body weight and creatinine; weight basis shown",
    ["mm7-ch31"],
  ],
  [
    "peds-fluids",
    "Maintenance and fasting deficit",
    "4–2–1 at any weight; deficit as maintenance × hours",
    ["mm7-ch51"],
  ],
  [
    "block-plan",
    "Nerve block volume planner",
    "Two agents as shares of their maximums, added",
    ["mm7-ch16", "barash9-ch22"],
  ],
  [
    "ebv",
    "Estimated blood volume",
    "Weight × the mL/kg you choose from the textbook table",
    ["mm7-ch51"],
  ],
  [
    "transfusion",
    "Expected rise after red cells",
    "Adult units or mL/kg; textbook rules of thumb",
    ["mm7-ch51"],
  ],
  [
    "cerebral-perfusion",
    "Cerebral perfusion pressure",
    "MAP minus ICP, or CVP when it is higher",
    ["mm7-ch26"],
  ],
  [
    "coronary-perfusion",
    "Coronary perfusion pressure",
    "Arterial diastolic pressure minus LVEDP",
    ["mm7-ch20"],
  ],
  [
    "dead-space",
    "Dead space fraction (Bohr)",
    "VD/VT from arterial and mixed expired CO2",
    ["mm7-ch23", "barash9-app1"],
  ],
].map(([id, title, summary, sources, aliases]) => ({
  id: id as string,
  title: title as string,
  summary: summary as string,
  sources: sources as string[],
  kind: "tool",
  aliases: (aliases as string[] | undefined) ?? [],
  quick: [],
  learn: [],
  related: [],
}));
export const topics: Entry[] = [
  {
    id: "anticoag",
    kind: "topic",
    title: "Anticoagulation & regional anesthesia",
    summary: "Drug, dose, renal function and event must all match.",
    aliases: ["neuraxial", "DOAC", "apixaban", "rivaroxaban", "enoxaparin"],
    sources: ["asra"],
    quick: [
      {
        title: "Choose the applicable branch",
        body: "Record the antithrombotic, indication and dose, last administration, renal function, planned block, catheter status and event (placement, removal or restart). Intervals for these events are not interchangeable.",
      },
      {
        title: "Timing table",
        body: "Hold and restart intervals for each agent are in the anticoagulation table in the library. Open the fifth-edition guideline and follow the locally adopted protocol; do not infer timing from another drug or dose.",
      },
    ],
    learn: [
      {
        title: "Additional context",
        body: "Document concurrent antithrombotics, traumatic puncture, bleeding risk and planned postoperative dosing. Discuss exceptions with the responsible specialist.",
      },
    ],
    related: ["hip", "cesarean"],
  },
  {
    id: "pocus",
    kind: "topic",
    title: "Perioperative point-of-care ultrasound",
    summary:
      "Basic heart views and the IVC, lung, FAST, gastric antrum, vascular access and the cricothyroid membrane, from Miller's Basics and Barash.",
    aliases: [
      "POCUS",
      "FoCUS",
      "focused cardiac ultrasound",
      "lung ultrasound",
      "gastric ultrasound",
      "FAST",
      "IVC",
      "B-lines",
      "pneumothorax ultrasound",
      "vascular access ultrasound",
      "cricothyroid membrane ultrasound",
    ],
    sources: [
      "millers-basics8-ch21",
      "barash9-ch27",
      "barash9-ch28",
      "mm7-ch19",
    ],
    quick: [
      {
        title: "Heart: four views and the IVC",
        body: "A basic exam answers yes-or-no questions (is there an effusion? is the LV squeezing?), not the advanced ones. Parasternal long axis (3rd–4th space left of the sternum): LV, LA, mitral and aortic valves, LVOT, RVOT; RVOT, LVOT and LA should be about the same size. Parasternal short axis (rotate about 90° clockwise): round LV at the papillary muscles; a D-shaped LV suggests RV pressure or volume overload; the RV is not fully seen, so do not judge its size here. Apical four chamber (near the point of maximal impulse, left side down): all four chambers; a foreshortened view makes the apex look round and thick. Subcostal: effusion and the IVC (Miller's Basics 8e ch 21).",
      },
      {
        title: "IVC",
        body: "Breathing spontaneously: an IVC under 21 mm that collapses well suggests a right atrial pressure under 3 mm Hg; over 21 mm and not collapsing suggests over 10 mm Hg. Positive-pressure ventilation changes the meaning, the evidence conflicts, and it is most useful at the extremes and when repeated (Miller's Basics 8e ch 21).",
      },
      {
        title: "Lung",
        body: "More sensitive than a chest film for pneumothorax; any probe works. Start at the 2nd intercostal space anteriorly (air rises; supine pneumothoraces sit anteriorly between the 2nd and 4th spaces) and image several spaces on both sides. Normal: pleural sliding ('sandy beach' on M-mode) and A-lines. Pneumothorax: no sliding ('bar code'), no B-lines, and a lung point where sliding begins. More than three B-lines in one space means interstitial disease (edema, pneumonia, fibrosis, contusion). Effusions sit posterolaterally; ultrasound finds as little as 20 mL, better than a chest film (Miller's Basics 8e ch 21).",
      },
      {
        title: "Gastric antrum",
        body: "For unknown fasting status or delayed emptying. Supine, then right lateral decubitus (better than semirecumbent); curvilinear probe in adults (linear in children), sagittal below the xiphoid, antrum in short axis beside the aorta, with liver, pancreas and superior mesenteric artery as landmarks. Empty: flat or a thick-walled 'bull's eye'. Clear fluid: anechoic, thin-walled, distended ('starry night' with bubbles). Solids: 'frosted glass' early, then heterogeneous. Antral area in right lateral decubitus = AP × CC × π / 4. A volume under 1.5 mL/kg (about 100 mL in an adult) is normal for a fasted patient and low risk; 1.5 mL/kg or more suggests a non-fasted state or delayed emptying (Miller's Basics 8e ch 21).",
      },
    ],
    learn: [
      {
        title: "FAST views",
        body: "Right upper quadrant (midaxillary line near the xiphoid level): liver, right kidney and diaphragm; fluid collects first in the hepatorenal pouch. Left upper quadrant (further back, knuckles to the bed): spleen, left kidney, diaphragm; fluid collects first around the spleen. Pelvis (just above the pubis, long and short axis): fluid beside or behind the bladder (rectovesical pouch in men, rectouterine and vesicouterine pouches in women); a decompressed bladder makes it hard to read. Ascites is chronic free fluid, so read with the history (Miller's Basics 8e ch 21).",
      },
      {
        title: "Vascular access",
        body: "Ultrasound guidance is the standard of care for internal jugular cannulation and is widely used for subclavian, femoral, radial and other arterial lines, and difficult peripheral veins. Scan before prepping to find small or thrombosed vessels; keep the probe, gel and field sterile; after skin puncture, scan dynamically, staying ahead of the needle tip and following it a few millimeters into the lumen (a 'bull's eye' of the tip in the vessel). After a central venous needle or cannula enters, confirm by manometry that it is not arterial. Ultrasound is essential when there is no arterial pulse (mechanical circulatory support) (Barash 9e ch 27).",
      },
      {
        title: "Airway: cricothyroid membrane",
        body: "The cricothyroid membrane joins the thyroid and cricoid cartilages, 1 to 1.5 fingerbreadths below the thyroid notch; in adults about 8–12 mm wide and 10–14 mm high, with the vocal folds as little as 0.9 cm above it. Puncture or cut in its inferior third and aim posteriorly. Only about a third of trainees found it by palpation in one study; ultrasound makes identification easier, including in obesity, and marking it in at-risk patients follows from the ASA difficult airway guideline's advice to assess every patient for a difficult surgical airway (Barash 9e ch 28). Ultrasound can also help confirm tracheal tube placement (Morgan & Mikhail 7e ch 19).",
      },
      {
        title: "Probes",
        body: "Linear (high frequency, shallow): nerve blocks, pneumothorax, gastric in thin adults and children. Phased array (small footprint, low frequency): heart, lung, pleura. Curvilinear (low frequency, wide field): abdomen, gastric antrum, deeper lung (Miller's Basics 8e ch 21).",
      },
    ],
    related: ["gastric-antrum", "ultrasound-basics"],
  },
  {
    id: "massive-transfusion",
    kind: "topic",
    title: "Massive transfusion and viscoelastic testing",
    summary:
      "Definitions, product ratios, citrate, fibrinogen and what TEG and ROTEM measure.",
    aliases: ["MTP", "TEG", "ROTEM", "thromboelastography", "FIBTEM", "PROPPR"],
    sources: ["barash9-ch17", "mm7-ch51"],
    quick: [
      {
        title: "Definitions",
        body: "Massive transfusion: the estimated blood volume replaced in under 24 h, or half of it in 1 h; for most adults that is about 10–20 units (M&M 7e ch 51). The older definition is 10 or more units of red cells (Barash 9e ch 17).",
      },
      {
        title: "Ratios",
        body: "Red cells, plasma and platelets are often given 1:1:1 in massive transfusion protocols (M&M 7e). In PROPPR, 1:1:1 against 1:1:2 did not change mortality at 24 h or 30 days, though fewer patients died of exsanguination by 6 h. The European ABC trauma guideline advises plasma:RBC of at least 1:2 only until coagulation results can guide therapy (Barash 9e ch 17).",
      },
      {
        title: "Calcium, fibrinogen, temperature",
        body: "Citrate binds calcium; hypocalcemia occurs in 70–97% of massive transfusions (Barash 9e) and is most likely above 1 unit per 5 min or with liver dysfunction (M&M 7e). Aim for fibrinogen at least 150 mg/dL in acute major bleeding; a cryoprecipitate unit carries at least 150 mg of fibrinogen (Barash 9e). Warm every product: massive transfusion is an absolute indication (M&M 7e).",
      },
    ],
    learn: [
      {
        title: "TEG and ROTEM",
        body: "Both measure clot formation in whole blood in a heated cup with a pin. TEG: R (reaction time), K (clot kinetics), α-angle, MA (maximum amplitude: clot strength), LY30 (lysis at 30 min). ROTEM equivalents: CT (clotting time), CFT (clot formation time), α-angle, MCF (maximum clot firmness), CLI30 (lysis index at 30 min). ROTEM's EXTEM (tissue factor), INTEM (ellagic acid), FIBTEM (platelets inhibited, so it separates fibrinogen from platelets), HEPTEM (heparinase) and APTEM (antifibrinolytic) point to plasma, platelets, fibrinogen or antifibrinolytic therapy. Reference ranges depend on the device and activator; use your laboratory's (Barash 9e ch 17).",
      },
      {
        title: "Why point-of-care testing",
        body: "The commonest nonsurgical cause of bleeding after massive transfusion is dilutional thrombocytopenia. Viscoelastic tests are more useful than PT, aPTT and fibrinogen in resuscitation, liver transplantation and cardiac surgery, and should guide platelet and plasma use (M&M 7e ch 51).",
      },
    ],
    related: ["mtp-tally", "teg-liver", "hemorrhage"],
  },
  {
    id: "ultrasound-basics",
    kind: "topic",
    title: "Ultrasound for regional anesthesia",
    summary:
      "Echogenicity, probe choice, in-plane versus out-of-plane, and practical scanning habits.",
    aliases: [
      "ultrasound physics",
      "probe",
      "transducer",
      "in-plane",
      "out-of-plane",
      "hyperechoic",
      "hypoechoic",
      "Doppler",
    ],
    sources: ["mm7-ch46", "barash9-ch36"],
    quick: [
      {
        title: "What the image shows",
        body: "Piezoelectric crystals send 1–20 MHz sound and turn the returning echoes into a grayscale image. Echoes form at interfaces between tissues of different acoustic impedance. Dense tissue (bone, connective tissue) reflects strongly and looks bright (hyperechoic), often with a shadow beneath; low-impedance tissue looks gray (hypoechoic); fluid such as blood looks black (anechoic). Nerves are best seen in cross-section (short axis), with a honeycomb pattern (M&M 7e ch 46; Barash 9e ch 36).",
      },
      {
        title: "Choosing the probe",
        body: "High frequency: sharper image but shallow penetration, for superficial nerves such as the brachial plexus above the clavicle. Low frequency: deeper but coarser, for deep targets such as the subgluteal sciatic nerve. Linear arrays give an undistorted image and are the usual first choice, but show a steep needle poorly; a curvilinear array returns more echo from a steep needle and suits deeper blocks (M&M 7e ch 46; Barash 9e ch 36).",
      },
      {
        title: "In-plane or out-of-plane",
        body: "In-plane: the needle runs along the long axis of the probe, so the whole shaft and tip are visible; it is the more common approach. Place the target toward the edge of the screen to leave room to see the shaft. Out-of-plane: the needle crosses the beam and appears only as a dot, so the tip is harder to follow (M&M 7e ch 46; Barash 9e ch 36).",
      },
    ],
    learn: [
      {
        title: "Practical habits",
        body: "Use enough gel: poor contact is a common cause of a poor image. Find a reliable landmark (bone or vessel) with a known relation to the nerve, then trace the nerve to the best block site. Master depth, gain and Doppler; Doppler separates vessels from nerves. Keep the probe sterile with a sleeve, or a transparent dressing for single injections. Inject 1–2 mL first to see spread; aim for spread around the nerve, which usually needs 10–30 mL (Barash 9e ch 36; M&M 7e ch 46).",
      },
      {
        title: "With a nerve stimulator",
        body: "Some combine the two: find the nerve with ultrasound, with the stimulator set at 0.3–0.5 mA as a warning that the tip is touching or inside the nerve. Motor response at 0.1–0.2 mA may mean intraneural placement and should be avoided. Dextrose 5% keeps the motor response; saline or local anesthetic abolishes it (Barash 9e ch 36).",
      },
    ],
    related: ["block-interscalene", "block-femoral", "block-checklist"],
  },
  {
    id: "neuraxial-anatomy",
    kind: "topic",
    title: "Neuraxial anatomy and landmarks",
    summary:
      "Where the cord and dural sac end, surface landmarks, and the needle path for spinal and epidural.",
    aliases: [
      "Tuffier",
      "Tuffier's line",
      "spinal anatomy",
      "epidural anatomy",
      "conus",
      "ligamentum flavum",
      "paramedian",
    ],
    sources: ["mm7-ch45"],
    quick: [
      {
        title: "Landmarks",
        body: "C7 is the most prominent cervical spinous process (C2 is the first palpable). With the arms at the side, T7 is usually level with the inferior angles of the scapulae. Tuffier's line between the highest points of the iliac crests usually crosses the L4 body or the L4–L5 interspace. A line between the posterior superior iliac spines crosses the S2 foramina. The sacral hiatus is a depression above the coccyx, the entry for caudal blocks. Use ultrasound when landmarks cannot be felt.",
      },
      {
        title: "Cord and dural sac",
        body: "The cord ends at about L1 in adults and L3 in children (it rises with age), so a lumbar puncture below L1 (L3 in a child) usually avoids it; the cauda equina roots float and tend to be pushed aside. The dural sac and the subarachnoid and subdural spaces end at about S2 in adults and often S3 in children, which matters for caudal blocks. Cervical nerves exit above their vertebrae, from T1 down below them.",
      },
      {
        title: "Midline needle path",
        body: "Skin, subcutaneous tissue, supraspinous ligament, interspinous ligament (the needle feels anchored), then the ligamentum flavum (a clear rise in resistance). Epidural: sudden loss of resistance to air or saline as the needle enters the epidural space. Spinal: continue through the dura–arachnoid until CSF flows freely. Shallow bone is usually the lower spinous process; deeper bone is the upper spinous process or a lamina: redirect.",
      },
      {
        title: "Paramedian approach",
        body: "For difficult backs (arthritis, kyphoscoliosis, prior spine surgery) and often for thoracic epidurals. Raise the wheal 2 cm lateral to the inferior tip of the upper spinous process and aim 10–25° toward the midline. Shallow bone is the medial lower lamina: redirect mainly upward and slightly lateral. Deep bone is the lateral lamina: redirect slightly cephalad and more medial.",
      },
    ],
    learn: [
      {
        title: "Vertebral column and ligaments",
        body: "7 cervical, 12 thoracic and 5 lumbar vertebrae, the fused sacrum and the coccyx. The spinal canal is bounded by the body, pedicles, transverse processes, laminae and spinous process; pedicle notches form the intervertebral foramina. The anterior and posterior longitudinal ligaments lie in front; the ligamentum flavum, interspinous and supraspinous ligaments lie behind. Cervical and lumbar spinous processes are nearly horizontal, so the needle needs little cephalad angle; thoracic ones slant steeply down and overlap, so thoracic epidural needles need much more cephalad angle.",
      },
      {
        title: "Meninges and spaces",
        body: "Pia mater (on the cord), arachnoid mater and dura mater. CSF lies in the subarachnoid space between pia and arachnoid; the subdural space between arachnoid and dura is a poorly defined potential space; the epidural space lies between the dura and the ligamentum flavum. Dural sleeves follow nerve roots a short way out of the foramina, so blocks near a foramen can spread subdurally or intrathecally.",
      },
      {
        title: "Blood supply",
        body: "One anterior spinal artery (from the vertebral arteries) supplies the anterior two-thirds of the cord; two posterior spinal arteries supply the posterior third. Radicular arteries reinforce them; the largest, the artery of Adamkiewicz, nearly always arises on the left and supplies the anterior lower two-thirds of the cord. Injury to it can cause anterior spinal artery syndrome.",
      },
      {
        title: "Positioning",
        body: 'Sitting makes the midline easier to find, especially in obese patients; flexing the back ("like an angry cat") widens the interlaminar target and brings the spine nearer the skin. Lateral decubitus in a fetal position with an assistant is also common. Jackknife (prone) suits anorectal surgery with isobaric or hypobaric solutions, but CSF will not flow freely, so confirm by aspiration.',
      },
    ],
    related: ["ob-neuraxial", "neuraxial-dose", "labor-epidural", "anticoag"],
  },
  {
    id: "ob-neuraxial",
    kind: "topic",
    title: "Obstetric neuraxial doses",
    summary:
      "Labor analgesia and cesarean anesthesia dose ranges, with pump settings.",
    aliases: [
      "labor epidural",
      "CSE",
      "spinal cesarean",
      "PIEB",
      "PCEA",
      "neuraxial",
      "intrathecal",
    ],
    sources: ["chestnut6-ch23", "chestnut6-ch26", "mm7-ch45"],
    quick: [
      {
        title: "Starting labor analgesia",
        body: "Epidural: bupivacaine or levobupivacaine 0.0625–0.125%, or ropivacaine 0.08–0.2%, 10–15 mL, often with fentanyl 50–100 mcg or sufentanil 5–10 mcg. Spinal (as in CSE): bupivacaine 1.25–2.5 mg or ropivacaine or levobupivacaine 2–3.5 mg, with fentanyl 15–25 mcg or sufentanil 1.5–5 mcg. Reduce each when the two are combined, after a local anesthetic test dose, or after recent systemic opioid (Chestnut 6e Table 23.2).",
      },
      {
        title: "Maintaining labor analgesia",
        body: "Bupivacaine or levobupivacaine 0.05–0.125%, or ropivacaine 0.08–0.2%, usually with fentanyl 1.5–3 mcg/mL or sufentanil 0.2–0.4 mcg/mL. Continuous infusion 8–15 mL/h. PCEA without a background infusion: 8–12 mL boluses, lockout 10–20 min; with a background of 4–8 mL/h: 5–8 mL, lockout 10–15 min. PIEB: 5–10 mL every 30–60 min, first bolus 15–45 min after the loading dose (Chestnut 6e Tables 23.5–23.7).",
      },
      {
        title: "Spinal for cesarean delivery",
        body: "Hyperbaric bupivacaine 7.5–15 mg (most use 10–15 mg with an opioid), lasting about 60–120 min to two-segment regression; fentanyl 10–25 mcg; sufentanil 2.5–5 mcg; morphine 100–200 mcg (analgesia about 12–24 h); hydromorphone 60–75 mcg. Epinephrine 100–200 mcg adds about 15–20 min (Chestnut 6e Table 26.6).",
      },
      {
        title: "Epidural for cesarean delivery",
        body: "Usually 15–25 mL: lidocaine 2% with epinephrine 5 mcg/mL (300–500 mg), 2-chloroprocaine 3% (450–750 mg), or bupivacaine or ropivacaine 0.5% (75–125 mg); fentanyl 50–100 mcg; morphine 3–4 mg; hydromorphone 0.6–1.5 mg. Less is needed when a labor epidural is extended (Chestnut 6e Table 26.7).",
      },
    ],
    learn: [
      {
        title: "Spinal dose and patient height",
        body: "For 12–15 mg hyperbaric bupivacaine at cesarean delivery, age, height, weight, body mass and vertebral column length did not change the block's spread; some clinicians adjust the dose only at extremes of height (under 152 cm or over 183 cm). Baricity, position, dose and site of injection matter most (Chestnut 6e ch 26; M&M 7e Table 45–2).",
      },
      {
        title: "Test dose",
        body: "A test dose aims to reveal an intravascular or intrathecal catheter: enough local anesthetic or marker to recognize, not enough to cause toxicity or a total spinal. The usual intravascular marker is epinephrine. Aspiration of a multi-orifice catheter detects most intravascular placements (Chestnut 6e ch 23). Neuraxial dose contents in Tools gives the mg and mcg in any test dose.",
      },
    ],
    related: ["labor-epidural", "neuraxial-dose", "anticoag"],
  },
  {
    id: "reversal",
    kind: "topic",
    title: "Neuromuscular reversal",
    summary: "Use measured block depth and product-specific context.",
    aliases: [
      "sugammadex",
      "TOF",
      "neostigmine",
      "neuromuscular monitoring",
      "train-of-four",
      "train of four ratio",
      "residual paralysis",
      "quantitative monitoring",
      "adductor pollicis",
      "depth of block",
      "extubation criteria",
    ],
    sources: ["bridion", "barash9-ch21", "asa-nmb-2023", "esaic-nmb-2023"],
    quick: [
      {
        title: "Sugammadex label context",
        body: "US labeling uses actual body weight: 2 mg/kg at return of T2, or 4 mg/kg at 1–2 post-tetanic counts with no TOF twitches. The 16 mg/kg immediate reversal regimen is specific to approximately 3 minutes after 1.2 mg/kg rocuronium; do not generalize it to vecuronium or pediatric immediate reversal.",
      },
      {
        title: "Before selecting a regimen",
        body: "Verify quantitative neuromuscular monitoring, the blocking agent, timing, renal function and contraindications. The label does not recommend use in severe renal impairment. Counsel about additional nonhormonal contraception for 7 days when applicable.",
      },
      {
        // J-K33: the six depths of block (Barash 9e ch 21, Table 21-7).
        title: "Depth of block by twitch count",
        body: [
          "• Complete: no response, not even to a post-tetanic count (PTC 0).",
          "• Deep: no train-of-four twitches, but post-tetanic count 1 or more.",
          "• Moderate: 1 to 3 train-of-four twitches.",
          "• Shallow: 4 twitches, train-of-four ratio under 0.4.",
          "• Minimal: 4 twitches, ratio 0.4 to 0.9.",
          "• Recovered: 4 twitches, ratio 0.9 or more.",
        ].join("\n"),
      },
      {
        // J-K33: reversal agent by depth (Barash 9e ch 21, Table 21-8; ASA 2023, ESAIC 2023).
        title: "Which agent suits which depth",
        body: [
          "• Sugammadex reverses deep, moderate or shallow aminosteroid block (rocuronium, vecuronium).",
          "• Neostigmine is reliable only at minimal depth; with quantitative monitoring it is acceptable at shallow depth.",
          "• Neither agent proves recovery: a ratio of 0.9 or more at the adductor pollicis does.",
        ].join("\n"),
      },
    ],
    learn: [
      {
        title: "Recovery assessment",
        body: "A drug administration does not establish recovery. Continue ventilation and quantitative monitoring through documented recovery under the locally adopted guideline.",
      },
      {
        // J-K33: the subjective blind zone and the role of quantitative monitoring (Barash 9e ch 21).
        title: "Quantitative monitoring",
        body: [
          "• Subjective fade can be absent while the train-of-four ratio is as low as 0.3 to 0.4, leaving a 0.4-to-0.9 blind zone.",
          "• Only a quantitative monitor measures the ratio; guidelines advise one whenever a nondepolarizer is given.",
          "• Clinical signs (head lift, grip, vital capacity) are insensitive and fail to detect residual paralysis.",
        ].join("\n"),
      },
      {
        // J-K33: monitoring site (Barash 9e ch 21; ASA 2023; ESAIC 2023).
        title: "Where to monitor",
        body: [
          "• The adductor pollicis (thumb, ulnar nerve) is the reference site; the first dorsal interosseous is close.",
          "• Avoid eye-muscle sites: they resist block and overread recovery, with far more residual paralysis reported.",
          "• If the eye was used during surgery, switch to ulnar stimulation before giving reversal.",
        ].join("\n"),
      },
      {
        // J-K33: AMG bias and normalization worked example (Barash 9e ch 21).
        title: "Acceleromyography and normalization",
        body: [
          "• Acceleromyography (AMG) reads higher than the mechanomyography reference, so aim for an AMG ratio of 0.95 to 1.0.",
          "• Normalizing divides each reading by the pre-block baseline: a reading of 0.95 against a 1.1 baseline becomes 0.85, below goal.",
        ].join("\n"),
      },
      {
        // J-K33: neostigmine dosing by depth (Barash 9e ch 21, Table 21-8).
        title: "Neostigmine dosing (Barash 9e)",
        body: [
          "• Reserve for minimal block (4 twitches, no fade): 15 to 30 mcg/kg.",
          "• Shallow block (ratio under 0.4) with quantitative monitoring: 40 to 50 mcg/kg; no added benefit above 50 mcg/kg.",
          "• Pair with glycopyrrolate about 0.2 mg per 1 mg neostigmine; peak effect is near 10 minutes.",
        ].join("\n"),
      },
      {
        // J-K33: sugammadex dosing by depth (Barash 9e ch 21; US label).
        title: "Sugammadex dosing (Barash 9e, label)",
        body: [
          "• Train-of-four count 2 or more: 2 mg/kg, recovering most patients to a ratio of 0.9 in 2 to 4 minutes.",
          "• Deep block (count 0 down to a post-tetanic count of 1 to 2): 4 mg/kg.",
          "• Immediate reversal about 3 minutes after 1.2 mg/kg rocuronium: 16 mg/kg. The elderly and renal failure may take longer.",
        ].join("\n"),
      },
      {
        // J-K33: guideline alignment (ASA 2023; ESAIC 2023).
        title: "What the guidelines agree on",
        body: [
          "• US (ASA 2023) and European (ESAIC 2023) guidelines both advise quantitative monitoring at the adductor pollicis and a ratio of 0.9 before extubation.",
          "• Both favour sugammadex for deep-to-shallow aminosteroid block and limit neostigmine to light block.",
        ].join("\n"),
      },
    ],
    related: ["infusion"],
  },
];
export const drugEntries: Entry[] = drugReferences.map((d) => ({
  id: `drug-${d.id}`,
  kind: "drug",
  title: d.name,
  summary: d.category,
  aliases: d.aliases,
  sources: [d.source],
  quick: [
    { title: "Scope", body: d.scope },
    { title: "Selected label context", body: d.dose },
    { title: "Key cautions", body: d.warning },
  ],
  learn: [
    { title: "Clinical context", body: d.learn },
    {
      title: "Review limits",
      body: "This concise reconciliation is not complete prescribing information. Check the source for contraindications, interactions, preparation, dose adjustments and monitoring.",
    },
  ],
  related: d.related,
}));
export const crisisEntries: Entry[] = [
  [
    "mh",
    "Malignant hyperthermia",
    "Rising CO₂ • rigidity • temperature change",
    ["mh", "mm7-ch52"],
    ["MH", "dantrolene"],
  ],
  [
    "last",
    "Local anesthetic systemic toxicity",
    "Seizure or cardiovascular instability after local anesthetic",
    ["last"],
    ["lipid", "LAST"],
  ],
  [
    "anaphylaxis",
    "Perioperative anaphylaxis",
    "Call for help • stop suspected trigger • resuscitate",
    ["rcuk"],
    ["allergy"],
  ],
  [
    "failed-airway",
    "Difficult / failed airway",
    "Call for expert help • prioritize oxygenation",
    ["das"],
    ["CICO", "cannot intubate"],
  ],
  [
    "hemorrhage",
    "Major hemorrhage",
    "Activate the local hemorrhage protocol",
    ["mm7-ch51"],
    ["MTP", "bleeding"],
  ],
  [
    "hypoxia",
    "Unexpected hypoxia",
    "Escalate • assess oxygen delivery and ventilation",
    ["monitor"],
    ["desaturation"],
  ],
  [
    "arrest",
    "Cardiac arrest",
    "Activate resuscitation • follow rhythm-specific algorithm",
    ["cpr"],
    ["CPR", "ACLS"],
  ],
].map(([id, title, summary, sources, aliases]) => ({
  id: id as string,
  title: title as string,
  summary: summary as string,
  sources: sources as string[],
  aliases: aliases as string[],
  kind: "crisis",
  quick: [],
  learn: [],
  related: [],
}));
export const cheatSheets = buildCheatSheets(crisisEntries);
export const cheatSheetEntries: Entry[] = cheatSheets.map(cheatSheetEntry);
export const assessmentEntries: Entry[] = [
  {
    id: "airway",
    kind: "tool",
    title: "Airway & OSA assessment",
    summary: "Unassessed states and adult STOP-Bang screening",
    aliases: ["STOP BANG", "Mallampati"],
    sources: ["stop", "das"],
    quick: [],
    learn: [],
    related: [],
  },
  {
    id: "pediatric",
    kind: "topic",
    title: "Pediatric preparation",
    summary: "Age-aware preparation checklist and explicit sizing limits",
    aliases: ["peds", "child", "neonate"],
    // L-10a: the v1 formulas this page shows, and the sources they were checked against (V-calc pediatric rows, G-07).
    sources: ["gas-v1", "mm7-ch42", "mm7-ch51", "aha2025-pals"],
    quick: [],
    learn: [],
    related: [],
  },
  {
    id: "preflight",
    kind: "tool",
    title: "Room preparation checklist",
    summary:
      "Session-based equipment and preparation checks, with the daily and before-each-case anesthesia machine checkout",
    aliases: [
      "MSMAIDS",
      "equipment",
      "machine checkout",
      "machine check",
      "pre-anesthesia checkout",
      "leak test",
    ],
    sources: ["ehrenwerth2-ch32"],
    quick: [],
    learn: [],
    related: [],
  },
];
export const catalog: Entry[] = [
  ...toolsCatalog,
  {
    id: "percent",
    kind: "tool",
    title: "Percent concentration",
    summary: "Convert percent w/v to mg/mL",
    aliases: ["concentration", "mg/ml"],
    sources: [],
    quick: [],
    learn: [],
    related: ["dilution"],
  },
  {
    id: "units",
    kind: "tool",
    title: "Measurement conversion",
    summary: "Weight and height unit conversion",
    aliases: ["pounds", "inches", "lb", "cm"],
    sources: [],
    quick: [],
    learn: [],
    related: ["body"],
  },
  ...topics,
  ...drugEntries,
  ...crisisEntries,
  ...cheatSheetEntries,
  cabgStepsEntry,
  positioningEntry,
  pacuEntry,
  temperatureEntry,
  antibioticProphylaxisEntry,
  pediatricAirwayEntry,
  adultAirwayEntry,
  electrolyteDisordersEntry,
  airwayPlanEntry,
  ...assessmentEntries,
  ...appstoreDrugEntries(new Set(drugReferences.map((d) => agentKey(d.name)))),
  ...appstoreToolEntries,
  localAnestheticEntry,
  anticoagulantEntry,
  neuraxialGuideEntry,
  ...pendingTopics,
  ...labEntries,
  ...blockEntries,
  ...setupEntries,
];
// M-06: links that named a retired September card now open its Jaffe setup.
for (const e of catalog)
  e.related = [...new Set(e.related.map((r) => procedureRedirects[r] ?? r))];
