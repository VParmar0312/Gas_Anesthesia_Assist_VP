/**
 * M-10: one colour, icon and short tag per kind of setup section or checklist phase, so a page can be scanned by
 * colour and read without it (the tag and icon carry the same meaning; B-10, N-08: never colour alone).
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
    | "layers"
    | "airway"
    | "activity"
    | "crisis"
    | "done"
    | "check";
  tag: string;
}

export const SECTION_STYLES: Record<SectionKind, SectionStyle> = {
  prepare: { kind: "prepare", tone: "slate", icon: "clock", tag: "Prepare" },
  surgery: { kind: "surgery", tone: "slate", icon: "book", tag: "Surgery" },
  room: { kind: "room", tone: "blue", icon: "layers", tag: "Room and drugs" },
  anesthetic: {
    kind: "anesthetic",
    tone: "purple",
    icon: "airway",
    tag: "Anesthetic",
  },
  intraop: {
    kind: "intraop",
    tone: "teal",
    icon: "activity",
    tag: "During the case",
  },
  position: {
    kind: "position",
    tone: "amber",
    icon: "layers",
    tag: "Positioning",
  },
  watch: { kind: "watch", tone: "rose", icon: "crisis", tag: "Watch for" },
  after: { kind: "after", tone: "green", icon: "done", tag: "After the case" },
  // W-05: the case's own phases, named by where the items came from.
  plan: { kind: "plan", tone: "blue", icon: "book", tag: "Your plan" },
  attending: {
    kind: "attending",
    tone: "amber",
    icon: "airway",
    tag: "Attending asks",
  },
  mine: { kind: "mine", tone: "green", icon: "check", tag: "Yours" },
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
