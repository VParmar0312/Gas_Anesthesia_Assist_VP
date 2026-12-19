/**
 * M-10: one icon and short tag per kind of setup section or checklist phase, so a page can be scanned by its icons
 * and read by its tags (B-10, N-08: never colour alone; U2.3: the colour is slate, or amber for a caution).
 */
import type { Tone } from "../constants/theme";

export type SectionKind =
  | "prepare"
  | "surgery"
  | "room"
  | "anesthetic"
  | "intraop"
  | "position"
  | "watch"
  | "after"
  | "plan"
  | "attending"
  | "mine";

export interface SectionStyle {
  kind: SectionKind;
  tone: Tone;
  icon:
    | "clock"
    | "book"
    | "pill"
    | "airway"
    | "activity"
    | "layers"
    | "caution"
    | "done"
    | "list"
    | "person"
    | "check";
  tag: string;
}

/**
 * U2.3 (S-077, D-60 FR4): checklist sections are not colour-coded. Every section is slate and told apart by its own
 * icon and tag; only "Watch for" is amber, with the caution icon, because it is a caution. Rose is only crisis or
 * destructive and purple only Suggested, so neither appears here.
 */
export const SECTION_STYLES: Record<SectionKind, SectionStyle> = {
  prepare: { kind: "prepare", tone: "slate", icon: "clock", tag: "Prepare" },
  surgery: { kind: "surgery", tone: "slate", icon: "book", tag: "Surgery" },
  room: { kind: "room", tone: "slate", icon: "pill", tag: "Room and drugs" },
  anesthetic: {
    kind: "anesthetic",
    tone: "slate",
    icon: "airway",
    tag: "Anesthetic",
  },
  intraop: {
    kind: "intraop",
    tone: "slate",
    icon: "activity",
    tag: "During the case",
  },
  position: {
    kind: "position",
    tone: "slate",
    icon: "layers",
    tag: "Positioning",
  },
  watch: { kind: "watch", tone: "amber", icon: "caution", tag: "Watch for" },
  after: { kind: "after", tone: "slate", icon: "done", tag: "After the case" },
  // W-05: the case's own phases, named by where the items came from.
  plan: { kind: "plan", tone: "slate", icon: "list", tag: "Your plan" },
  attending: {
    kind: "attending",
    tone: "slate",
    icon: "person",
    tag: "Attending asks",
  },
  mine: { kind: "mine", tone: "slate", icon: "check", tag: "Yours" },
};

/** Order matters: the first pattern that matches the section or phase title wins. */
const RULES: [RegExp, SectionKind][] = [
  [/^your plan$/i, "plan"],
  [/^attending preferences$/i, "attending"],
  [/^my items$/i, "mine"],
  [/watch|concern|risk|complication|crisis|hemorrhage|bleeding/i, "watch"],
  [/after the case|before you leave|post-?op|pacu|recovery/i, "after"],
  [/before you go in|before the case|pre-?op|prepare/i, "prepare"],
  [/procedure at a glance|surgery|operation/i, "surgery"],
  [/room|monitor|equipment|access|drug/i, "room"],
  [
    /induction|airway|neuraxial|general anesthesia|regional|block|spinal|epidural/i,
    "anesthetic",
  ],
  [/position/i, "position"],
  [/maintenance|emergence|during|after delivery|intra-?op/i, "intraop"],
];

export function sectionStyle(title: string): SectionStyle {
  const hit = RULES.find(([re]) => re.test(title));
  return SECTION_STYLES[hit ? hit[1] : "prepare"];
}
