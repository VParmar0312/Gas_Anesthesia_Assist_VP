/**
 * S-004 (packet 004; ops/v3/fable/05-CASE-FLOW-SPEC.md §4.2–4.4): where a to-do item sits on the case page.
 *
 * Checklists name their own phases (23 different names across the 34 curated lists), so two cases never have the
 * same headings. The case page instead groups every item into one fixed set of sections, in one fixed order, and an
 * empty section is not drawn. Placement is presentation only: no item's text changes and none is dropped (D-44, D-12).
 *
 * Pure. An item may carry its own `section`, `kind` or `tier` (curation); otherwise they are derived here from where
 * the item came from, its phase and its words. tests/case-sections.test.ts measures the derivation against a
 * hand-labelled sample (tests/fixtures/todo-labels.json).
 */
import type { AcgmeCase } from "./acgme/caseModel";
import { ROOM_SOURCE } from "./caseRoom";

export type TodoSection =
  | "preop"
  | "room"
  | "airway"
  | "drugs"
  | "lines"
  | "blocks"
  | "conduct"
  | "attending"
  | "watch"
  | "postop"
  | "other";
export type TodoKind = "do" | "know";
export type TodoTier = "core" | "standard" | "specific";

/** The fixed order of the page. "preop" and "conduct" were added to the eight of the spec; see its §4.3 note. */
export const SECTION_ORDER: readonly TodoSection[] = [
  "preop",
  "room",
  "airway",
  "drugs",
  "lines",
  "blocks",
  "conduct",
  "attending",
  "watch",
  "postop",
  "other",
];

export const SECTION_TITLE: Record<TodoSection, string> = {
  preop: "Before the case",
  room: "Room",
  airway: "Airway",
  drugs: "Drugs",
  lines: "Lines and monitors",
  blocks: "Blocks",
  conduct: "During the case",
  attending: "Attending preferences",
  watch: "Watch for",
  postop: "After the case",
  other: "Other",
};

export interface Placeable {
  text: string;
  from: string;
  phase: string;
  source?: string;
  section?: TodoSection;
  kind?: TodoKind;
  tier?: TodoTier;
}

const has = (re: RegExp, s: string) => re.test(s);

// Phase names, lower case. A phase that is itself a crisis ("Hypoxemia on one-lung ventilation") is a Watch-for list.
const WATCH_PHASE = /^watch for|^hypox|^if .* (fails|falls)/;
const POSTOP_PHASE = /^after the case|^before you leave|^post/;
const PREOP_PHASE = /^before you go in|^prepare|^before the case/;
const ROOM_PHASE = /^room|^positioning|^turning prone|machine|suction|special/;

// Word rules, tried in this order on the item's first clause (up to the first semicolon), because that clause says
// what the item is about; later clauses add detail. Each list names things, not actions, so a sentence about a drug
// goes to Drugs whether it says "give", "have ready" or "avoid".
const WATCH_TEXT =
  /^(sudden|refractory|rising|falling)\b|^be ready for\b|^[^:;.]{0,70}(\w*spasm|\breflex|\bembolism|pneumothorax|capnothorax|false passage|arrest|asystole|hypoxemia|desaturation|hypotension|hypertension|bradycardia|tachycardia|arrhythmias?)\b[^:;.]{0,60}:|^[^:;.]{0,60}\bcan (cause|precede|mean)\b/i;
const POSITION =
  /^(prone|semiprone|supine|lateral|sitting|beach chair|head of the table|head[- ]down|head[- ]up|turn\b)|\bpad (the|pressure)\b|\bpressure points\b/i;
const ROOM_TEXT =
  /\b(fluoroscopy|lead protection|electrocautery|defibrillator|standards:|bypass ready|cpb team|forced-air warmer|or at \d)/i;
const BLOCK =
  /\b(nerve blocks?|plane blocks?|field blocks?|tap block|esp block|erector spinae|quadratus|pecs|serratus|paravertebral|interscalene|supraclavicular|infraclavicular|axillary block|femoral (nerve )?block|adductor canal|popliteal|sciatic|ipack|fascia iliaca|peng|ankle block|scalp block|lumbar plexus|cervical plexus|retrobulbar|peribulbar|caudal|epidural|spinal(?! (cord|surgery|fusion|column|stenosis|instrumentation|level))|subarachnoid block|intrathecal|neuraxial|cse\b|regional\b|local infiltration|wound infiltration|block supplies)/i;
const NOT_BLOCK = /\bbite block\b/i;
const AIRWAY =
  /\b(airway|intubat|extubat|reintubat|laryngoscop|videolaryngoscop|general endotracheal|endotracheal|geta\b|ett\b|(the|oral|tracheal|single-lumen) tube\b|double-lumen|bronchial blocker|bronchoscop|fib(re|er)optic|lma\b|laryngeal mask|supraglottic|mask ventilat|preoxygenat|pre-oxygenat|rapid[- ]sequence|rsi\b|cricoid|one-lung|lung isolation|jet ventilat|tracheostom|aspiration risk|full stomach|bite block|cuff (sealed|toward|leak|pressure))/i;
// "IV" names a line only with a gauge or a count; "2 g IV" is a route.
const LINES =
  /\b(\d{2}(–\d{2})? ?(g|gauge)\b|^ivs?\b|\b(one|two|second|large-bore|peripheral)\b[^;.]*\bivs?\b|iv access|piv|cannula\b|arterial line|a-line|art line|central (line|venous)|cvc\b|cvp\b|introducer|pa catheter|pulmonary artery catheter|bis\b|processed eeg|nirs\b|cerebral oximet|foley|urinary catheter|temperature probe|nerve stimulator|twitch monitor|evoked potential|ssep|mep\b|neuromonitor|precordial doppler|5-lead|invasive (monitor|pressure)|monitoring lines|rapid infuser|blood (in the room|available)|cell sav)/i;
const DRUG =
  /\b(\d+(\.\d+)?\s?(mg|mcg|µg|g|units?|iu|meq|mmol)(\/kg)?\b(?!\/dl)|mg\/kg|mcg\/kg|infusion|bolus|antibiotic|antifibrinolytic|cefazolin|vancomycin|clindamycin|gentamicin|metronidazole|propofol|etomidate|ketamine|midazolam|fentanyl|remifentanil|sufentanil|hydromorphone|morphine|succinylcholine|rocuronium|vecuronium|cisatracurium|sugammadex|neostigmine|glycopyrrolate|atropine|ephedrine|phenylephrine|norepinephrine|epinephrine|vasopressin|nitroglycerin|esmolol|labetalol|nicardipine|clevidipine|dexamethasone|ondansetron|aprepitant|scopolamine|acetaminophen|ketorolac|ibuprofen|tranexamic|txa\b|heparin|protamine|oxytocin|methylergonovine|carboprost|misoprostol|magnesium|insulin|mannitol|osmotic therapy|dexmedetomidine|lidocaine|bupivacaine|ropivacaine|tetracaine|sevoflurane|desflurane|isoflurane|tiva\b|relaxation is|drawn up|premedicat|ponv prophylaxis|standard emergence)/i;

/**
 * The section of one item. Order of the rules: what curation set; who it came from; phases that are sections in
 * themselves (watch, after, room set-up); then what the words name; then the phase's default.
 */
export function sectionFor(item: Placeable): TodoSection {
  if (item.section) return item.section;
  if (item.from === "attending") return "attending";
  const phase = item.phase.toLowerCase();
  const text = item.text.trim();
  const first = text.split(";")[0];
  if (has(WATCH_PHASE, phase)) return "watch";
  if (has(POSTOP_PHASE, phase))
    return /^.{0,40}\bextubat/i.test(text) ? "airway" : "postop";
  // Room set-up (MS MAIDS) keeps its own letters: Airway, IV and Drugs items go to those sections, the rest to Room.
  if (item.source === ROOM_SOURCE) {
    if (/^airway/.test(phase)) return "airway";
    if (/^iv\b|^monitors/.test(phase)) return "lines";
    if (/^drugs/.test(phase)) return "drugs";
    return "room";
  }
  if (/^positioning|^turning prone/.test(phase)) return "room";
  if (has(PREOP_PHASE, phase)) {
    // Before the case, only a block to discuss moves out: an assessment that mentions a drug stays an assessment.
    if (has(BLOCK, first) && /\b(consent|discuss|offer)\b/i.test(first))
      return "blocks";
    return "preop";
  }
  if (item.from === "setup" && has(WATCH_TEXT, first)) return "watch";
  if (has(POSITION, first)) return "room";
  if (has(ROOM_TEXT, first)) return "room";
  if (has(BLOCK, first) && !has(NOT_BLOCK, first)) return "blocks";
  if (has(AIRWAY, first)) return "airway";
  if (has(LINES, first)) return "lines";
  if (has(DRUG, first)) return "drugs";
  if (has(ROOM_PHASE, phase)) return "room";
  if (item.from === "plan" || item.from === "mine") return "other";
  return "conduct";
}

// A sentence that starts by telling the reader to do something.
export const IMPERATIVE =
  /^(agree|aim|ask|aspirate|assess|avoid|add|apply|arrange|attach|book|bring|call|check|choose|confirm|consider|continue|correct|cover|cross-?match|decide|discuss|do|draw|empty|ensure|examine|extubate|find|follow|get|give|have|hold|identify|induce|insert|intubate|irrigate|keep|know|leave|limit|listen|look|lower|maintain|make|mark|measure|minimize|monitor|note|obtain|offer|order|pad|place|plan|position|postpone|pre-?oxygenate|prepare|protect|put|raise|read|recheck|record|recover|reduce|repeat|replace|restart|reverse|review|run|secure|send|set|start|stop|support|take|tape|tell|test|titrate|treat|turn|use|verify|warm|warn|watch (the|her|his|their)|withhold)\b/i;
// Verbs that are only ever an instruction in these lists, wherever they stand in the sentence.
const TELLS =
  /\b(get|treat|check|give|keep|avoid|ask|tell|stop|hydrate|resuscitate|examine|confirm|ensure|consider|discuss|look for|read|hold|continue|wear|protect|secure|aspirate|blow|exclude|reinsert|listen|postpone|drain|reverse|watch breathing|monitor breathing)\b/i;
// A sentence that states what tends to happen: a third-person verb, a frequency, a percentage or a list of risks.
const STATES =
  /\b(is|are) (common|usual|likely|unlikely|rare|frequent|typical|possible|not essential|unnecessary|reported|described|linked|worrisome|permanent)\b|^(usually|often|commonly|most|many|some|expect|typically|rarely)\b|\b(can|may|tends? to) (be|cause|occur|follow|develop|last|need|present|worsen|not|begin|paralyze|reduce)\b|\b(lasts|rises|lowers|resolves|raises|complicates|causes|depends|means|starts|begins|sets|lets|fills|grows|moves|falls|prolongs)\b|\b(is|are) often\b|\bdo(es)? not (need|cause)\b|\b(risks?|complications?):|\b(under|about|over|up to) \d+(–\d+)?\s?%|\d\s?% (of|depending)\b/i;

/**
 * "do" is something to tick; "know" is something to keep in mind, which the page shows without a checkbox. A
 * Watch-for item is "know" even when it says what to do if it happens. Elsewhere an item is "know" only when it
 * states what tends to happen and gives no instruction anywhere.
 */
export function kindFor(item: Placeable): TodoKind {
  if (item.kind) return item.kind;
  if (sectionFor(item) === "watch") return "know";
  if (item.from !== "setup") return "do";
  const text = item.text.trim();
  if (/^watch for\b/i.test(text)) return "know";
  if (has(IMPERATIVE, text)) return "do";
  const afterColon = text.includes(":")
    ? text.slice(text.indexOf(":") + 1).trim()
    : "";
  if (afterColon && has(IMPERATIVE, afterColon)) return "do";
  if (has(TELLS, text)) return "do";
  // The first clause says what the item is; a set-up item with a remark after it ("IV × 1; conversion is rare") is
  // still something to do.
  return has(STATES, text.split(";")[0]) ? "know" : "do";
}

/**
 * Whether the page gives the item a checkbox. Deliberately narrower than `kindFor`: reading "know" from an item's
 * words is right for 86% of held-out items (run 133), and a wrong "know" would take away a checkbox the resident
 * wants. So only an item its author put under a Watch-for phase, or one curation marked, goes without one; the rest
 * can be ticked. S-028 sets `kind` on the curated items, after which this follows it.
 */
export function hasCheckbox(item: Placeable): boolean {
  if (item.kind) return item.kind === "do";
  return !(item.from === "setup" && has(WATCH_PHASE, item.phase.toLowerCase()));
}

/**
 * Drives depth (spec §4.4): room set-up is "standard" (the same for every case of its kind); a matched setup's own
 * items, the note, the attending's preferences and the resident's own items are "specific".
 */
export function tierFor(item: Placeable): TodoTier {
  if (item.tier) return item.tier;
  return item.source === ROOM_SOURCE ? "standard" : "specific";
}

export interface SectionGroup<T> {
  section: TodoSection;
  title: string;
  items: T[];
  /** Items that count (`counts`) and how many are ticked; the others are not counted. */
  done: number;
  total: number;
  /** S-681: steps not counted because their condition is not met. */
  ifNeeded: number;
  /** The first unticked "do" item's text, shown on a collapsed section. */
  next?: string;
}

/** Items grouped into the fixed sections, in the fixed order; each keeps its place in the stored order. */
export function groupBySection<T extends Placeable & { done: boolean }>(
  items: readonly T[],
  anesthesia: readonly string[] = [],
): SectionGroup<T>[] {
  const by = new Map<TodoSection, T[]>();
  for (const i of items) {
    const s = sectionFor(i);
    by.set(s, [...(by.get(s) ?? []), i]);
  }
  return SECTION_ORDER.filter((s) => by.has(s)).map((s) => {
    const list = by.get(s)!;
    const todo = list.filter((i) => counts(i, anesthesia));
    return {
      section: s,
      title: SECTION_TITLE[s],
      items: list,
      done: todo.filter((i) => i.done).length,
      total: todo.length,
      ifNeeded: list.filter((i) => hasCheckbox(i)).length - todo.length,
      // review of 684f1df: the same choice as Today's hero, a thing to do before a thing to know (S-045)
      next: nextAction(list, anesthesia)?.text,
    };
  });
}

/**
 * S-385: a list may head a phase with a condition ("If she is pregnant"). The case page has no phase headings, so the
 * line itself says it, and such a line is never the next step, unless the condition is a general anesthetic and the case
 * is down as one.
 */
const condition = (item: Placeable): string | undefined =>
  /^if\b/i.test(item.phase) ? item.phase.replace(/^if she is /i, "If ") : undefined;
export const lineText = (item: Placeable): string => {
  const only = condition(item);
  return only ? `${only}: ${item.text}` : item.text;
};
/** The anesthesia types a case is down as, for the two below. */
export const plannedAnesthesia = (c: { draft: AcgmeCase }): readonly string[] =>
  c.draft.kind === "procedure" ? c.draft.anesthesia : [];
/**
 * S-704: a line of a checklist that holds only on a condition of its own: "If ..." at its start or right after its heading
 * ("Acute cholecystitis: if septic, ..."), or a heading with one conditional step and nothing more ("Severe lung disease:
 * agree with the surgeon if open is safer."). A line with another part, which may hold for everyone, is not one: "examine
 * the back and check coagulation if indicated". Nor is "If negative, ...": that is the result a test is expected to have.
 */
const OPENS_IF = /^(?:[^:.;]*:\s*)?(if\b(?! negative\b).*)/i;
const ONE_STEP_IF = /^[^:.;]*:(?:(?! and )[^,;.(])*\b(if\b[^,;.(]*)\.?$/i;
const ownCondition = (item: Placeable): string | undefined =>
  item.from === "setup" ? (OPENS_IF.exec(item.text) ?? ONE_STEP_IF.exec(item.text))?.[1] : undefined;
/** The recorded anesthesia types say whether "If general anesthesia" holds; no other condition is recorded. */
const heldBack = (item: Placeable, anesthesia: readonly string[]): boolean => {
  const only = condition(item) ?? ownCondition(item);
  return !!only && !(/^if general\b/i.test(only) && anesthesia.some((a) => a === "General"));
};
/** S-681: a step to tick counts once its condition is met, or it is ticked: a man's list ends without "If pregnant". */
const counts = (item: Placeable & { done: boolean }, anesthesia: readonly string[]): boolean =>
  hasCheckbox(item) && (item.done || !heldBack(item, anesthesia));

/**
 * Progress of a whole checklist: the items that count. An item to keep in mind has no checkbox, so counting it would
 * leave every checklist unfinished. `next` is the first item still to tick
 * that no condition holds back (S-385). `ifNeeded`: the unticked ones that count only if they apply.
 */
export function checklistProgress<T extends Placeable & { done: boolean }>(
  items: readonly T[],
  anesthesia: readonly string[] = [],
): { done: number; total: number; ifNeeded: number; next?: T } {
  const todo = items.filter((i) => counts(i, anesthesia));
  return {
    done: todo.filter((i) => i.done).length,
    total: todo.length,
    ifNeeded: items.filter(hasCheckbox).length - todo.length,
    next: todo.find((i) => !i.done),
  };
}

/**
 * S-045: the line Today's hero shows under "Next": the first unticked item that is something to do. An item that only
 * says what to know (a patient profile, a monitoring list) is skipped; with no such item left, the first unticked one.
 */
export function nextAction<T extends Placeable & { done: boolean }>(
  items: readonly T[],
  anesthesia: readonly string[] = [],
): T | undefined {
  const open = items.filter((i) => counts(i, anesthesia) && !i.done);
  return open.find((i) => kindFor(i) === "do") ?? open[0];
}

export type Depth = "full" | "focused" | "minimal";
export const DEPTHS: readonly Depth[] = ["full", "focused", "minimal"];
export const DEPTH_LABEL: Record<Depth, string> = {
  full: "Full",
  focused: "Focused",
  minimal: "Minimal",
};
const DEPTH_SHOWS: Record<Depth, string> = {
  full: "Every item is shown.",
  focused: "Room set-up is left out.",
  minimal:
    "Only the plan's items, your attending's preferences, your own items, Watch for and suggestions.",
};
/** What the chosen depth shows and how many items it leaves out; the items stay on the case (D-12). */
export function depthNote(depth: Depth, hidden: number): string {
  return hidden
    ? `${DEPTH_SHOWS[depth]} ${hidden} ${hidden === 1 ? "item is" : "items are"} not shown and ${hidden === 1 ? "stays" : "stay"} on the case.`
    : depth === "full"
      ? DEPTH_SHOWS.full
      : `${DEPTH_SHOWS[depth]} Nothing on this case is left out.`;
}

/**
 * What a depth shows at once (spec §4.4). Nothing is removed from the case: `rest` holds what is one tap away.
 * Full: everything. Focused: all but room set-up. Minimal: the note, the attending's preferences, the resident's own
 * items, Watch for and anything suggested.
 */
export function atDepth<
  T extends Placeable & { done: boolean; suggested?: boolean },
>(items: readonly T[], depth: Depth): { shown: T[]; rest: T[] } {
  const keep = (i: T) => {
    if (depth === "full") return true;
    if (depth === "focused") return tierFor(i) !== "standard";
    return i.from !== "setup" || !!i.suggested || sectionFor(i) === "watch";
  };
  return {
    shown: items.filter(keep),
    rest: items.filter((i) => !keep(i)),
  };
}

/** The default depth for a training year (spec §4.4): CA-1 and students full, CA-2 focused, CA-3 and later minimal. */
export function defaultDepth(year: number | undefined): Depth {
  return year === 2
    ? "focused"
    : year !== undefined && year >= 3
      ? "minimal"
      : "full";
}

/** S-317: names a deleted line. One over 60 characters is cut after its last whole word, without the comma left there. */
export const deletedNote = (text: string): string => lineNote("Deleted", text, 60);
/** S-417: names a ticked line, shorter: with Undo it is one row of the pinned footer. */
export const tickedNote = (text: string): string => lineNote("Ticked", text, 20);
function lineNote(did: string, text: string, most: number): string {
  if (text.length <= most) return `${did} “${text}”.`;
  const words = text.slice(0, most + 1).replace(/\s+\S*$/, "").slice(0, most);
  return `${did} “${words.replace(/[\s,;:.(–—-]+$/, "")}…”`;
}
