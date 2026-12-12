// J-K07: daily and before-each-case anesthesia machine checkout.
// The 15 tasks and their order are the 2008 ASA Recommendations for Pre-Anesthesia Checkout Procedures as summarized
// in Ehrenwerth 2e ch 32, Table 32-1; the "how" lines are Gas's own summary of that chapter's rationale for each item.
// The ASA guideline is a template for a department's own checkout: the machine's manual and local policy come first,
// which is why the screen says so above the list.

export type CheckoutWho =
  "Provider" | "Provider and technician" | "Provider or technician";

export interface CheckoutItem {
  id: string;
  /** Item number in Table 32-1's daily list. */
  item: number;
  task: string;
  how: string;
  who: CheckoutWho;
  /** Also repeated before every case (Table 32-1, second list). */
  eachCase: boolean;
}

export const CHECKOUT_SOURCES = ["ehrenwerth2-ch32"];

export const checkoutItems: CheckoutItem[] = [
  {
    id: "pac-1",
    item: 1,
    task: "Backup oxygen cylinder and self-inflating bag present and working",
    how: "A full cylinder with a regulator and a way to open it, separate from the machine and pipeline, plus a bag that ventilates.",
    who: "Provider and technician",
    eachCase: false,
  },
  {
    id: "pac-2",
    item: 2,
    task: "Suction strong enough to clear the airway",
    how: "Quick test: the open tubing should hold onto a fingertip and hang by its own weight.",
    who: "Provider and technician",
    eachCase: true,
  },
  {
    id: "pac-3",
    item: 3,
    task: "Machine on and running on wall (AC) power",
    how: "Check the power indicator, not just that the screen is on: on battery, the first sign of a failed outlet can be a shutdown. Desflurane vaporizers need power too.",
    who: "Provider or technician",
    eachCase: false,
  },
  {
    id: "pac-4",
    item: 4,
    task: "Required monitors present, with alarms working",
    how: "Cuffs and probes at hand; breathe through the circuit for a capnogram; pulse oximeter reads on a finger and alarms when removed. Set alarm limits to department defaults.",
    who: "Provider or technician",
    eachCase: true,
  },
  {
    id: "pac-5",
    item: 5,
    task: "Machine oxygen cylinder has enough pressure",
    how: "Open, read, then close the cylinder. A full E cylinder may last only about 30 minutes if an oxygen-driven ventilator is used.",
    who: "Provider and technician",
    eachCase: false,
  },
  {
    id: "pac-6",
    item: 6,
    task: "Pipeline pressures 50 psig or more",
    how: "Normal US pipeline pressure is 50–55 psig (345–380 kPa) for oxygen, air and nitrous oxide; look at the hoses and connections too.",
    who: "Provider and technician",
    eachCase: false,
  },
  {
    id: "pac-7",
    item: 7,
    task: "Vaporizers filled and filler ports closed",
    how: "A partly open filler port is a common leak. Turn on the high and low agent alarms.",
    who: "Provider",
    eachCase: true,
  },
  {
    id: "pac-8",
    item: 8,
    task: "No leak between the flowmeters and the common gas outlet",
    how: "Use the test the machine's manual names. Negative-pressure test: a collapsed suction bulb on the gas outlet stays collapsed over 10 seconds, repeated with each vaporizer on.",
    who: "Provider or technician",
    eachCase: false,
  },
  {
    id: "pac-9",
    item: 9,
    task: "Scavenging system working",
    how: "No automated check covers it. The reservoir bag should stay slightly inflated; with the circuit closed, pressure should not fall below about −1 cm H₂O.",
    who: "Provider or technician",
    eachCase: false,
  },
  {
    id: "pac-10",
    item: 10,
    task: "Oxygen monitor calibrated and low-oxygen alarm tested",
    how: "Reads 21% in room air and over 90% after an oxygen flush; set the low limit above 21% (25–30% is a sensible default) and hear it alarm.",
    who: "Provider or technician",
    eachCase: false,
  },
  {
    id: "pac-11",
    item: 11,
    task: "CO₂ absorbent not exhausted",
    how: "Replace it when the color has changed. Inspired CO₂ above 0 on the capnogram is a surer sign; also replace it if gas was left flowing for a long or unknown time (dry absorbent).",
    who: "Provider or technician",
    eachCase: true,
  },
  {
    id: "pac-12",
    item: 12,
    task: "Breathing circuit pressure and leak test",
    how: "With the circuit you will use: flows off, APL closed, Y-piece blocked, flush to about 30 cm H₂O and hold at least 10 seconds; then open the APL and pressure should fall to zero.",
    who: "Provider and technician",
    eachCase: true,
  },
  {
    id: "pac-13",
    item: 13,
    task: "Gas flows through the circuit in both directions",
    how: "Flow test with a test lung or second bag on the Y-piece, by hand and on the ventilator; a leak test does not find obstruction or a stuck valve.",
    who: "Provider and technician",
    eachCase: true,
  },
  {
    id: "pac-14",
    item: 14,
    task: "Checkout documented",
    how: "In the anesthesia record; some machines keep a dated log of their automated checks.",
    who: "Provider and technician",
    eachCase: true,
  },
  {
    id: "pac-15",
    item: 15,
    task: "Ventilator settings confirmed: anesthesia time out",
    how: "Just before induction: monitors working, capnogram and SpO₂ showing, flows and ventilator settings right for this patient, bag/vent switch on bag, vaporizers filled.",
    who: "Provider",
    eachCase: true,
  },
];

export type CheckoutMode = "daily" | "case";

export const CHECKOUT_MODES: { id: CheckoutMode; label: string }[] = [
  { id: "daily", label: "First case of the day" },
  { id: "case", label: "Before each case" },
];

export function checkoutFor(mode: CheckoutMode): CheckoutItem[] {
  return mode === "daily"
    ? checkoutItems
    : checkoutItems.filter((i) => i.eachCase);
}

/** Daily keys predate the split. A new case must never inherit those marks. */
export const checkoutSession = (mode: CheckoutMode) =>
  checkoutFor(mode).map((item) =>
    mode === "daily" ? item : { ...item, id: "case-" + item.id },
  );

export function resetCaseCheckout(checked: string[]) {
  const keys = new Set(checkoutSession("case").map((item) => item.id));
  return checked.filter((key) => !keys.has(key));
}
