import type { Entry } from "./catalog";

// J-K51: antibiotic prophylaxis by procedure. Gas's own summary of Stoelting 6e ch 41 (Antimicrobials, Antiseptics,
// Disinfectants, and Management of Perioperative Infection), whose Tables 41.1 and 41.2 reproduce the 2013
// ASHP/IDSA/SIS/SHEA guideline doses, redosing intervals and agents by procedure, and Barash 9e ch 8 (Inflammation,
// Wound Healing, and Infection: timing, tourniquets, redosing after blood loss, Table 8-5 on beta-lactam allergy).
// Where Gas already adopted a newer, more specialized guideline (HerniaSurge 2018 for groin hernia, D-52) the page
// follows it and names the older recommendation. The v1 antibiotic calculator stays as it is (D-12); its values are
// checked under V-calc.
export const antibioticProphylaxisEntry: Entry = {
  id: "antibiotic-prophylaxis",
  kind: "topic",
  title: "Antibiotic prophylaxis by procedure",
  summary:
    "When to give it, adult and pediatric doses, redosing, penicillin allergy, and the usual agent for each kind of operation (ASHP/IDSA/SIS/SHEA 2013).",
  aliases: [
    "antibiotic prophylaxis",
    "surgical prophylaxis",
    "surgical site infection",
    "SSI",
    "preoperative antibiotics",
    "cefazolin",
    "cefazolin dose",
    "Ancef",
    "cefoxitin",
    "redosing antibiotics",
    "penicillin allergy",
    "beta-lactam allergy",
    "vancomycin prophylaxis",
    "clindamycin",
    "MRSA",
  ],
  sources: [
    "stoelting6-ch41",
    "barash9-ch8",
    "lit-herniasurge2018",
    "lit-himebauch2016",
    "lit-decock2017",
  ],
  quick: [
    {
      title: "Timing",
      body: [
        "• Start within 60 minutes before incision; vancomycin and fluoroquinolones within 120 minutes, because they run slowly (ASHP 2013).",
        "• A 2016 review found no difference anywhere inside 120 minutes before incision; earlier, or after incision, infection rose (Stoelting).",
        "• Bolus cefazolin reaches tissue within minutes, so 0–30 minutes before incision works; doses given before long positioning drift past 60 minutes (Barash).",
        "• With a tourniquet, finish the dose at least 5 minutes before inflation.",
        "• Confirm the agent at the time-out: the surgeon may want cultures first. If none is given, record why.",
        "• Already on treatment antibiotics for the infection (e.g., appendicitis): usually no separate prophylactic dose.",
      ].join("\n"),
    },
    {
      title: "Adult doses and redosing",
      body: [
        "• Cefazolin 2 g, 3 g at 120 kg or more; redose every 4 hours.",
        "• Cefoxitin 2 g, every 2 hours. Cefotetan 2 g, every 6 hours. Cefuroxime 1.5 g, every 4 hours. Ampicillin-sulbactam 3 g, every 2 hours.",
        "• Clindamycin 900 mg, every 6 hours. Vancomycin 15 mg/kg and metronidazole 500 mg: no redose in a usual case.",
        "• Gentamicin 5 mg/kg once, on dosing weight when actual weight is over 120% of ideal: ideal + 0.4 × (actual − ideal).",
        "• Count the redosing interval from the start of the first dose, about twice the half-life.",
      ].join("\n"),
    },
    {
      title: "Children",
      body: [
        "• Never more than the adult dose.",
        "• Cefazolin 30 mg/kg; cefoxitin and cefotetan 40 mg/kg; cefuroxime 50 mg/kg; ampicillin-sulbactam 50 mg/kg of ampicillin.",
        "• Clindamycin 10 mg/kg; vancomycin 15 mg/kg; metronidazole 15 mg/kg; gentamicin 2.5 mg/kg.",
        "• Fluoroquinolones are not first choice in children (more adverse events in trials).",
        "• Gas's case setups use 30 mg/kg of cefazolin (ASHP; muscle levels covered S. aureus for 98.9% of spinal fusion time, Himebauch 2016).",
        "• On bypass, cefazolin levels fall: one study's model added a dose at bypass start, raising target attainment from 59% to over 94% (De Cock 2017).",
      ].join("\n"),
    },
    {
      title: "Bleeding, kidneys, stopping",
      body: [
        "• Redose after blood loss over 1,500 mL (ASHP, in Stoelting); Barash puts it at about half to one blood volume.",
        "• Kidney failure lengthens the half-life: redosing can wait, the first dose stays the same.",
        "• Extensive burns shorten it: redose sooner.",
        "• Stop within 24 hours. Longer courses add resistance and C. difficile, not protection.",
      ].join("\n"),
    },
    {
      title: "Penicillin allergy",
      body: [
        "• About 90% of reported penicillin allergies are not confirmed on testing; ask what actually happened.",
        "• Cross-reactivity with cephalosporins is about 1%. Give cefazolin unless the penicillin reaction was anaphylaxis, hives, angioedema, bronchospasm, or Stevens–Johnson or TEN.",
        "• Then clindamycin or vancomycin; add aztreonam, gentamicin or one fluoroquinolone dose where gram-negative organisms are likely.",
        "• Cephalosporin anaphylaxis usually starts 30–60 minutes after the dose: hives, bronchospasm, collapse. Never give that drug again.",
      ].join("\n"),
    },
    {
      title: "Vancomycin and MRSA",
      body: [
        "• Not routine: only for MRSA colonization or high suspicion (recent hospital or nursing home stay, dialysis) or a true beta-lactam allergy.",
        "• Less effective than cefazolin against methicillin-sensitive S. aureus: with MRSA, add vancomycin to cefazolin rather than replace it.",
        "• Infuse slowly: fast infusion releases histamine (flushing, hypotension).",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Heart, chest and vessels",
      body: [
        "• Cardiac surgery, device insertion and VADs: cefazolin or cefuroxime; allergy: clindamycin or vancomycin.",
        "• Lung resection, thoracotomy and VATS: cefazolin or ampicillin-sulbactam.",
        "• Vascular surgery: cefazolin. Not routine for brachiocephalic procedures, though grafts or patches (e.g., carotid endarterectomy) may benefit.",
        "• Heart and lung transplant: cefazolin, adjusted to donor or recipient cultures.",
      ].join("\n"),
    },
    {
      title: "Abdomen",
      body: [
        "• Entering the stomach or duodenum (bariatric, pancreaticoduodenectomy): cefazolin; allergy: clindamycin or vancomycin plus gentamicin, aztreonam or a fluoroquinolone.",
        "• Open biliary: cefazolin, cefoxitin, cefotetan or ampicillin-sulbactam; ceftriaxone only for cholecystitis or biliary infection.",
        "• Laparoscopic cholecystectomy: none when low risk; many risk factors appear only during surgery, so one dose for all is reasonable.",
        "• Uncomplicated appendicitis: cefoxitin, cefotetan, or cefazolin with metronidazole.",
        "• Colorectal: cefazolin with metronidazole, cefoxitin, cefotetan, ampicillin-sulbactam, ceftriaxone with metronidazole, or ertapenem; oral antibiotics with the bowel preparation.",
        "• Small bowel: cefazolin; if obstructed, add metronidazole or use cefoxitin or cefotetan.",
        "• Groin hernia: none for average-risk open repair, and none for laparo-endoscopic repair (HerniaSurge 2018, which Gas follows); ASHP 2013 lists cefazolin.",
      ].join("\n"),
    },
    {
      title: "Head, neck, brain and eye",
      body: [
        "• Clean head and neck: none. With a prosthesis: cefazolin or cefuroxime.",
        "• Clean-contaminated cancer surgery: cefazolin or cefuroxime with metronidazole, or ampicillin-sulbactam; allergy: clindamycin. Tonsillectomy and sinus surgery are excepted.",
        "• Craniotomy, CSF shunts and intrathecal pumps: cefazolin; allergy: clindamycin or vancomycin.",
        "• Eye: topical antibiotic drops before surgery; cefazolin 100 mg under the conjunctiva or 1–2.5 mg into the anterior chamber at the end is optional.",
      ].join("\n"),
    },
    {
      title: "Obstetrics, gynecology and urology",
      body: [
        "• Cesarean delivery: cefazolin; allergy: clindamycin with gentamicin.",
        "• Hysterectomy, vaginal or abdominal: cefazolin, cefotetan, cefoxitin or ampicillin-sulbactam.",
        "• Urology without entering the urinary tract: cefazolin. Entering it, clean: cefazolin. Clean-contaminated: cefazolin with metronidazole, or cefoxitin.",
        "• Lower tract instrumentation with infection risk factors, including transrectal prostate biopsy: a fluoroquinolone, trimethoprim-sulfamethoxazole or cefazolin.",
        "• Penile and other prostheses: cefazolin, with or without an aminoglycoside.",
      ].join("\n"),
    },
    {
      title: "Bones, skin and transplant",
      body: [
        "• Hand, knee or foot surgery without implants: none.",
        "• Spine, hip fracture, internal fixation and joint replacement: cefazolin; allergy: clindamycin or vancomycin.",
        "• Plastic surgery with risk factors or clean-contaminated: cefazolin or ampicillin-sulbactam.",
        "• Liver transplant: piperacillin-tazobactam, or cefotaxime with ampicillin. Pancreas or pancreas-kidney: cefazolin, with fluconazole when fungal risk is high.",
        "• These cover wound infection only, not antiviral or antifungal prophylaxis after transplant.",
      ].join("\n"),
    },
  ],
  related: ["antibiotics", "gas-calculators", "anaphylaxis", "setup-cesarean"],
};

// Stoelting 6e Table 41.1 (ASHP/IDSA/SIS/SHEA 2013): the prophylactic dose, the pediatric dose (never above the
// adult dose) and the redosing interval counted from the start of the first dose. "none" is the guideline's "not
// applicable": no redose in a case of usual length. The cheat sheet (M-03a) is built from this table, and a test
// checks that the page above states the same numbers.
export type ProphylaxisAgent = {
  agent: string;
  adult: string;
  child: string;
  redoseHours: number | null;
};

export const prophylaxisAgents: ProphylaxisAgent[] = [
  {
    agent: "Cefazolin",
    adult: "2 g; 3 g at 120 kg or more",
    child: "30 mg/kg",
    redoseHours: 4,
  },
  { agent: "Cefoxitin", adult: "2 g", child: "40 mg/kg", redoseHours: 2 },
  { agent: "Cefotetan", adult: "2 g", child: "40 mg/kg", redoseHours: 6 },
  { agent: "Cefuroxime", adult: "1.5 g", child: "50 mg/kg", redoseHours: 4 },
  {
    agent: "Ampicillin-sulbactam",
    adult: "3 g",
    child: "50 mg/kg of ampicillin",
    redoseHours: 2,
  },
  { agent: "Ampicillin", adult: "2 g", child: "50 mg/kg", redoseHours: 2 },
  { agent: "Aztreonam", adult: "2 g", child: "30 mg/kg", redoseHours: 4 },
  {
    agent: "Ceftriaxone",
    adult: "2 g",
    child: "50–75 mg/kg",
    redoseHours: null,
  },
  { agent: "Ertapenem", adult: "1 g", child: "15 mg/kg", redoseHours: null },
  {
    agent: "Piperacillin-tazobactam",
    adult: "3.375 g",
    child: "80–100 mg/kg of piperacillin",
    redoseHours: 2,
  },
  { agent: "Clindamycin", adult: "900 mg", child: "10 mg/kg", redoseHours: 6 },
  {
    agent: "Vancomycin",
    adult: "15 mg/kg",
    child: "15 mg/kg",
    redoseHours: null,
  },
  {
    agent: "Metronidazole",
    adult: "500 mg",
    child: "15 mg/kg",
    redoseHours: null,
  },
  {
    agent: "Gentamicin",
    adult: "5 mg/kg once, on dosing weight",
    child: "2.5 mg/kg",
    redoseHours: null,
  },
  {
    agent: "Ciprofloxacin",
    adult: "400 mg",
    child: "10 mg/kg",
    redoseHours: null,
  },
];

/** B23: the larger dose at this weight, "3g", for an agent whose row above has a weight step (cefazolin only), else null. */
export function weightStepDose(agent: string, weightKg: number): string | null {
  const row = prophylaxisAgents.find((a) => a.agent === agent);
  const step = /; ([\d.]+) g at (\d+) kg or more$/.exec(row?.adult ?? "");
  return step && weightKg >= Number(step[2]) ? `${step[1]}g` : null;
}
