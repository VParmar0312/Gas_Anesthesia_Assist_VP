import type { Entry } from "./catalog";
import type { CaseChecklist } from "./caseChecklists";

// J-K30 (library part): the airway plan made before induction, structured as the Difficult Airway Society's 2015
// Plans A–D for unanticipated difficult intubation (Frerk 2015, read in full from PMC), with the view-grading systems
// and videolaryngoscopy notes from Barash 9e ch 28. Gas's own summary in original words. Like the failed-airway crisis
// card, this page does not teach a surgical airway technique; it names when front-of-neck access is reached.
export const airwayPlanEntry: Entry = {
  id: "airway-plan",
  kind: "topic",
  title: "Difficult airway: the plan before induction (Plans A–D)",
  summary:
    "Brief the failed-intubation plan before induction: mask and laryngoscopy, then a supraglottic airway, a final face-mask attempt, and front-of-neck access, with attempt limits at each step.",
  aliases: [
    "difficult airway",
    "airway plan",
    "failed intubation",
    "DAS algorithm",
    "Plan A",
    "Plan B",
    "CICO",
    "can't intubate can't oxygenate",
    "Cormack-Lehane",
    "videolaryngoscope",
    "supraglottic airway",
    "apneic oxygenation",
  ],
  sources: ["das-2015", "barash9-ch28", "asa-airway-2022"],
  quick: [
    {
      title: "Before induction",
      body: [
        "• Brief the failed-intubation plan with the team before induction, especially for urgent surgery.",
        "• Position for laryngoscopy (head-up and ramped where it helps) and preoxygenate every patient.",
        "• Add nasal oxygen during apnea for high-risk patients.",
        "• Have a videolaryngoscope ready for the first attempt or rescue; Barash 9e notes the ASA task force advises this for every intubation.",
      ].join("\n"),
    },
    {
      title: "Plan A: mask ventilation and intubation",
      body: [
        "• Aim for success at the first attempt; at most three laryngoscopy attempts, plus a fourth by a more experienced colleague (3 + 1).",
        "• Change something before each new attempt: position, device or blade, adjunct, depth of block or operator.",
        "• If intubation is difficult, ensure full neuromuscular block and take cricoid pressure off.",
        "• If it still fails, declare failed intubation aloud and move to Plan B.",
      ].join("\n"),
    },
    {
      title: "Plan B: supraglottic airway",
      body: [
        "• Goal is oxygenation, through a second-generation supraglottic airway.",
        "• At most three insertions: two with the preferred device, one with an alternative; a size change counts as an attempt.",
        "• Once oxygenating, stop and think: wake the patient, intubate through the device with a fiberoptic scope, continue on the device, or rarely go to front-of-neck access.",
        "• If the case is not urgent, waking the patient is the safest choice.",
      ].join("\n"),
    },
    {
      title: "Plan C: final face-mask attempt",
      body: [
        "• Declare failed supraglottic ventilation and try the face mask once more.",
        "• If the mask oxygenates, keep oxygenating and wake the patient, with full reversal of block.",
        "• If the mask cannot oxygenate, ensure full paralysis before critical hypoxia, then declare can't intubate, can't oxygenate (CICO).",
      ].join("\n"),
    },
    {
      title: "Plan D: front-of-neck access",
      body: [
        "• Reached once CICO is declared; keep trying to oxygenate from above meanwhile.",
        "• DAS 2015 names scalpel cricothyroidotomy as the preferred rescue and asks every anesthetist to practise it; follow the locally adopted protocol.",
        "• It needs complete neuromuscular block: if sugammadex was given earlier, a relaxant other than rocuronium or vecuronium is required.",
      ].join("\n"),
    },
  ],
  learn: [
    {
      title: "Oxygenation buys time",
      body: [
        "• A healthy adult breathing room air desaturates to 90% within 1–2 minutes of apnea; preoxygenation can stretch this to about 8 minutes.",
        "• In obesity, a 20–25° head-up position and continuous positive airway pressure during preoxygenation delay hypoxia.",
        "• Nasal cannula oxygen up to 15 L/min during apnea, or purpose-made high-flow nasal oxygen, extends safe apnea time.",
      ].join("\n"),
    },
    {
      title: "Neuromuscular block when the airway is difficult",
      body: [
        "• Full block abolishes laryngeal reflexes, improves chest compliance and makes mask ventilation and intubation easier.",
        "• If rapid sugammadex reversal of rocuronium is part of the plan, the 16 mg/kg dose must be ready at once.",
        "• Reversal does not guarantee an open upper airway: residual anesthetic, trauma and edema can still obstruct it.",
      ].join("\n"),
    },
    {
      title: "Grading the view",
      body: [
        "• Mallampati classes: I, uvula, pillars and soft palate seen; II, pillars and soft palate; III, soft and hard palate; IV, hard palate only.",
        "• Cormack–Lehane at laryngoscopy: grade 1, whole glottis; 2, posterior glottis; 3, epiglottis tip only; 4, no more than the soft palate.",
        "• Grade 3 or 4 occurs in 1.5% to 8.5% of adult laryngoscopies.",
        "• Grade 2A (some cord seen) intubates more easily than 2B (arytenoids only); 3a has a liftable epiglottis, 3b does not.",
      ].join("\n"),
    },
    {
      title: "Videolaryngoscopy",
      body: [
        "• The camera sits near the blade tip, so no direct line of sight is needed; intubation success approaches 97% to 98%.",
        "• It moves the cervical spine less than direct laryngoscopy.",
        "• A good view does not guarantee easy tube passage: in one study placement took about 16 seconds longer than with direct laryngoscopy.",
      ].join("\n"),
    },
  ],
  related: ["airway", "reversal"],
};

/**
 * J-K30d: the airway plan as items on a case, so the resident briefs and prepares Plans A–D for that patient. The
 * items restate the page above (DAS 2015 with Barash 9e ch 28) as things to have ready; Plan D names the kit and the
 * local protocol only, never a technique (App Store 1.4.1, as on the failed-airway card).
 */
export const AIRWAY_PLAN_SOURCE = "airway-plan";

export function airwayPlanChecklist(): CaseChecklist {
  const das = ["das-2015"];
  const both = ["das-2015", "barash9-ch28"];
  return {
    setupId: AIRWAY_PLAN_SOURCE,
    curated: true,
    differences: [],
    phases: [
      {
        phase: "Airway plan: before induction",
        items: [
          {
            text: "Brief Plans A–D with the team before induction",
            sources: das,
          },
          {
            text: "Position for laryngoscopy (head-up or ramped where it helps); preoxygenate",
            sources: both,
          },
          {
            text: "Nasal oxygen during apnea if the patient is high risk",
            sources: das,
          },
          { text: "Videolaryngoscope in the room", sources: both },
        ],
      },
      {
        phase: "Airway plan: A and B",
        items: [
          {
            text: "Plan A: device and blade chosen; at most 3 + 1 attempts, change something each time",
            sources: das,
          },
          {
            text: "Plan B: second-generation supraglottic airway, size chosen, in the room",
            sources: das,
          },
        ],
      },
      {
        phase: "Airway plan: C and D",
        items: [
          {
            text: "Plan C: face mask and oral airway ready for a final attempt",
            sources: das,
          },
          {
            text: "Plan D: front-of-neck kit checked, per the local protocol",
            sources: das,
          },
          {
            text: "If sugammadex will be given: a relaxant other than rocuronium or vecuronium at hand",
            sources: das,
          },
        ],
      },
    ],
  };
}
