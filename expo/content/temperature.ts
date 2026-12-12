import type { Entry } from "./catalog";

// J-K52: temperature management card. Gas's own summary of Ehrenwerth 2e ch 14 (Temperature Monitoring: heat loss,
// effects of mild hypothermia, monitoring sites, the Sessler/MHAUS guidelines, the SCIP measure, warming devices)
// and the MGH Textbook of Anesthetic Equipment ch 19 (Patient Warming Devices: passive and active warming, prewarming,
// device burns and the ASTM surface temperature limits). The OR crisis for malignant hyperthermia stays on the OR tab.
export const temperatureEntry: Entry = {
  id: "temperature",
  kind: "topic",
  title: "Temperature: monitoring, warming and hypothermia",
  summary:
    "Why patients cool under anesthesia, when and where to measure core temperature, how to keep it above 36 °C, and the burns warming devices can cause.",
  aliases: [
    "temperature",
    "hypothermia",
    "perioperative hypothermia",
    "warming",
    "forced air warming",
    "Bair Hugger",
    "prewarming",
    "temperature probe",
    "esophageal temperature",
    "fluid warmer",
    "normothermia",
    "overheating",
  ],
  sources: ["ehrenwerth2-ch14", "mgh1-ch19"],
  quick: [
    {
      title: "Why patients cool",
      body: [
        "• General anesthesia drops core temperature 0.5–1.5 °C in the first 30 minutes as heat moves from core to periphery, then about 0.3 °C per hour until a plateau.",
        "• Neuraxial anesthesia also lowers the vasoconstriction and shivering thresholds; rewarming is slower afterwards.",
        "• Heat leaves mostly by radiation, then convection; cold fluids and open cavities add conduction and evaporation.",
        "• Higher risk: neonates, infants, older adults, burns, trauma, low body weight, long open cases.",
      ].join("\n"),
    },
    {
      title: "When and where to measure",
      body: [
        "• Measure core temperature in most general anesthetics over 30 minutes, and in regional cases when a change is intended, expected or suspected.",
        "• Core sites: distal esophagus (about 45 cm from the nose in adults), nasopharynx, tympanic membrane, bladder, pulmonary artery blood.",
        "• Rectal lags and misleads; skin reflects perfusion, not core, unless corrected.",
        "• US quality measure: general or neuraxial cases of 60 minutes or more need one temperature of 36 °C or above in the 30 minutes before or 15 minutes after anesthesia end.",
      ].join("\n"),
    },
    {
      title: "Keeping the patient warm",
      body: [
        "• Prewarm 15–30 minutes before induction with forced air: less redistribution cooling afterwards.",
        "• Forced air is the most used active method; resistive (conductive fabric) blankets work as well.",
        "• Cover what is not prepped; one cotton blanket cuts heat loss about 30%; warmed blankets comfort but add no heat.",
        "• Warm fluids and blood for large volumes; raise room temperature for children, older adults and burns.",
        "• Airway humidifiers and heat and moisture exchangers help little on their own.",
      ].join("\n"),
    },
    {
      title: "Burns from warming",
      body: [
        "• Never blow a forced-air hose without its blanket ('free hosing'): the nozzle exceeds 48 °C and has caused severe burns.",
        "• No forced air over ischemic limbs, such as the legs during an aortic cross-clamp.",
        "• No warmed fluid bags or bottles against the skin; heat lamps no closer than the maker specifies.",
        "• Circulating-water mattresses burn at pressure points.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "What mild hypothermia does",
      body: [
        "• Under 1 °C of cooling tripled wound infections after colon surgery and lengthened stay about 20%.",
        "• Impairs platelets and clotting enzymes: more blood loss and transfusion in hip arthroplasty trials.",
        "• About threefold more morbid cardiac events; shivering can raise oxygen use 135–468% for a time.",
        "• Slows drugs: 2 °C of cooling more than doubles vecuronium's duration; propofol levels run about 30% higher.",
        "• Shivering after anesthesia: meperidine 12.5–25 mg IV (Ehrenwerth) with rewarming.",
      ].join("\n"),
    },
    {
      title: "Too hot",
      body: [
        "• Commonest intraoperative cause is overwarming, especially children under full-body warmers for small peripheral cases.",
        "• Rising end-tidal CO2 with rigidity or acidosis is malignant hyperthermia until shown otherwise: see the MH crisis card.",
        "• Fever in the PACU is usually infection (urologic, dental, abscess, dirty cavities, aspiration).",
      ].join("\n"),
    },
    {
      title: "Device limits",
      body: [
        "• Forced air (ASTM): average contact surface 46 °C or less, maximum 48 °C.",
        "• Circulating water (ASTM): average 42 °C or less, maximum 43 °C.",
        "• Fluid warmers heat to as much as 41 °C but are not patient warmers except during massive transfusion.",
        "• One litre of room-temperature crystalloid, or one refrigerated unit, lowers mean body temperature about 0.25 °C.",
      ].join("\n"),
    },
  ],
  related: ["mh", "pacu"],
};
