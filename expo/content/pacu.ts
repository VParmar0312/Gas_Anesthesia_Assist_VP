import type { Entry } from "./catalog";

// J-K26: PACU card. Gas's own summary of Barash 9e ch 54 (Table 54-1 admission report, Table 54-2 discharge scores,
// admission monitoring, discharge criteria, hypothermia), Miller's Basics 8e ch 39 (Boxes 39.1–39.12: airway,
// hypoxemia, blood pressure, delirium, delayed emergence, discharge principles from the 2013 ASA guidelines) and
// Morgan & Mikhail 7e ch 56 (shivering, discharge, block regression). Where the books give different numbers the page
// shows both and names the book.
export const pacuEntry: Entry = {
  id: "pacu",
  kind: "topic",
  title: "PACU: handoff, common problems and discharge",
  summary:
    "What to hand over at PACU arrival, how to work through airway obstruction, low saturation, low or high blood pressure, delirium, slow waking and cold patients, and when a patient may leave.",
  aliases: [
    "PACU",
    "recovery room",
    "post anesthesia care unit",
    "postanesthesia care",
    "PACU handoff",
    "handover",
    "delayed emergence",
    "emergence delirium",
    "emergence agitation",
    "postoperative hypoxemia",
    "residual neuromuscular block",
    "shivering",
    "PACU discharge criteria",
  ],
  sources: ["barash9-ch54", "millers-basics8-ch39", "mm7-ch56"],
  quick: [
    {
      title: "Handoff to the PACU nurse",
      body: [
        "• Stay with the patient until the nurse has the first vital signs, the monitors are on and the airway, breathing and circulation suit the team taking over.",
        "• Before the case: allergies, illnesses, home medicines, acute problems, premedication with times (antibiotic, beta-blocker, antiemetic), blocks and baseline pain.",
        "• The case: procedure, anesthetic, airway and how hard it was, relaxant and reversal, opioid times and doses, fluids, blood loss, urine, events, drugs given.",
        "• Now: airway, breathing, consciousness, pain, rhythm, pressure, volume status, lines and catheters, infusions checked by name and rate.",
        "• After: acceptable vital signs, urine and blood loss, surgical instructions, problems to expect, orders, and how to reach the anesthesiologist.",
      ].join("\n"),
    },
    {
      title: "On arrival",
      body: [
        "• Pulse oximetry and at least one ECG lead throughout; capnography if ventilated or at risk of hypoventilation.",
        "• Vital signs every 5 minutes for the first 15 minutes, then every 15 minutes at least.",
        "• Record temperature, consciousness, pain, nausea and neuromuscular function on arrival and at discharge.",
        "• Most common problems: nausea and vomiting (10%), needing airway support (7%), hypotension (3%); airway and circulation cause the worst outcomes.",
      ].join("\n"),
    },
    {
      title: "Airway obstruction",
      body: [
        "• Most often lost pharyngeal tone from anesthetics, opioids or relaxant: jaw thrust, CPAP by mask, then an oral or nasal airway, a supraglottic airway or a tube.",
        "• Residual block is common (20–40%) and may show only once the patient lies still; the pharynx needs a train-of-four ratio over 0.9, measured.",
        "• Laryngospasm: suction, jaw thrust and CPAP; if it persists, succinylcholine (Miller's Basics: 0.1–1 mg/kg IV or 4 mg/kg IM); never force a tube through closed cords.",
        "• Neck hematoma after thyroid or carotid surgery: open the wound to decompress; plan a difficult airway with a surgeon present.",
        "• Known or suspected sleep apnea: continuous oximetry, their own CPAP, fewer opioids and benzodiazepines.",
      ].join("\n"),
    },
    {
      title: "Low saturation",
      body: [
        "• Commonest early causes: atelectasis and hypoventilation. Sit up, deep breaths, oxygen, CPAP.",
        "• Hypoventilation alone lowers oxygen on room air: a PaCO2 of 80 mm Hg leaves an alveolar PO2 near 50 mm Hg.",
        "• Also think of aspiration, pulmonary edema (fluid, after obstruction, transfusion), pneumothorax, embolism, low cardiac output, shivering, and an empty or disconnected oxygen supply.",
        "• Oximetry does not show ventilation, especially on oxygen: watch breathing.",
        "• Nasal cannula adds about 4% oxygen per L/min (6 L/min about 44%); a face mask needs at least 5 L/min.",
      ].join("\n"),
    },
    {
      title: "Low or high blood pressure",
      body: [
        "• Low: sort it as hypovolemic (bleeding, losses, neuraxial sympathectomy), distributive (sepsis, anaphylaxis, high spinal, adrenal), cardiogenic (ischemia, arrhythmia, drugs, local anesthetic toxicity) or obstructive (tamponade, tension pneumothorax, embolism).",
        "• Check hemoglobin at the bedside if bleeding is possible; beta-blockers hide the tachycardia of hypovolemia.",
        "• High: usually pain, known hypertension or missed morning doses; also hypoxemia, hypercapnia, full bladder, shivering, withdrawal.",
        "• New ST or T changes in a high-risk patient: 12-lead ECG and troponin. Only 35% of postoperative infarctions caused typical chest pain in one study.",
      ].join("\n"),
    },
    {
      title: "Confusion and slow waking",
      body: [
        "• Delirium: screen before discharge (CAM or Nu-DESC). Reorient, glasses and hearing aids, treat pain, avoid anticholinergics, benzodiazepines and meperidine.",
        "• Haloperidol only for agitated delirium that endangers the patient, at the lowest dose (Miller's Basics: from 0.5–1 mg).",
        "• Emergence agitation is brief: over 30% of children (peak age 2–4), 3–5% of adults.",
        "• Slow waking: a response is expected within 60–90 minutes. Check airway and circulation, agents off, temperature, focal signs, residual block, glucose and a blood gas with sodium.",
        "• Then consider reversal (Miller's Basics: naloxone 40 mcg every 2 min up to 200 mcg; flumazenil 0.1–0.2 mg every minute up to 1 mg); a focal sign means a stroke call.",
      ].join("\n"),
    },
    {
      title: "Cold and shivering",
      body: [
        "• Aim for at least 36 °C; the US quality measure asks for it within 15 minutes of PACU arrival.",
        "• Hypothermia adds 40–90 minutes to the stay, prolongs relaxants and sedation, and raises bleeding, infection and ischemia risk.",
        "• Forced-air warming and warmed fluids; oxygen, since shivering can raise oxygen use by up to 200%.",
        "• Meperidine works best with rewarming (Morgan & Mikhail: 10–25 mg IV); shivering should have stopped before transfer.",
      ].join("\n"),
    },
    {
      title: "Ready to leave",
      body: [
        "• Awake and oriented enough to call for help; protects the airway; breathing and oxygen with some reserve.",
        "• Pressure and pulse near baseline and steady for at least 15 minutes; pain and nausea controlled; shivering resolved.",
        "• Observed after the last IV opioid or sedative: at least 15 minutes (Barash), 20–30 minutes (Morgan & Mikhail); oxygen off for 15 minutes before leaving.",
        "• A modified Aldrete or PADS score of 9 or more supports discharge; a physician stays responsible.",
        "• Not routine: voiding, drinking or a minimum stay. Going home needs a responsible adult.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Residual block and reversal",
      body: [
        "• Clinical signs persist to a ratio of 0.7; touch, sight and 5-second tetanus do not detect residual block.",
        "• The 5-second head lift is insensitive; holding a tongue depressor between the incisors matches a ratio near 0.85.",
        "• Hypothermia, respiratory acidosis, low calcium, high magnesium and several antibiotics prolong a nondepolarizing block.",
        "• Sugammadex works at any depth, usually within minutes; neostigmine needs a twitch and is slower and less predictable. The reversal page in Library has the doses.",
      ].join("\n"),
    },
    {
      title: "Pulmonary edema after surgery",
      body: [
        "• Usually cardiogenic from fluid or heart failure.",
        "• After obstruction (laryngospasm): within about 90 minutes, pink frothy sputum; oxygen, diuresis, positive pressure; watch 2–12 hours.",
        "• Transfusion-related lung injury: 2–6 hours after plasma-containing products, with fever and hypotension; about 80% recover in 48–96 hours.",
      ].join("\n"),
    },
    {
      title: "Rhythm, urine and blocks",
      body: [
        "• Sinus tachycardia: pain, agitation, hypoventilation, hypovolemia, shivering. New atrial fibrillation: control the rate; cardiovert if unstable.",
        "• Bradycardia is often drug-related (beta-blocker, neostigmine, opioid, dexmedetomidine) or a high spinal.",
        "• Oliguria is usually volume: a 500–1000 mL crystalloid challenge if fluid is safe; FENa under 1% suggests a prerenal cause.",
        "• A spinal or epidural block not wearing off 6 hours after the last dose needs urgent neurologic review and imaging for hematoma (Morgan & Mikhail).",
      ].join("\n"),
    },
    {
      title: "Levels of recovery",
      body: [
        "• Phase I is close nursing care; phase II is for less invasive cases and home readiness.",
        "• Healthy patients after local, plexus or peripheral blocks may go straight to phase II.",
        "• Choose the level by condition, procedure and anesthetic, not by age, ASA class, location or insurance.",
      ].join("\n"),
    },
  ],
  related: ["aldrete", "pads", "reversal"],
};
