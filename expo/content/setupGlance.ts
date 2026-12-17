/**
 * M-12 (rescoped by 03 §5, "Case setup: tier 1 = position · duration · blood loss from the existing at a glance"): the
 * glance line under a case setup's title. Every value is cut verbatim from the setup's own text (Jaffe-sourced
 * "Procedure at a glance" and "Positioning"), never reworded or computed; a value the text does not state plainly
 * is left out rather than guessed. Precision first: when a setup gives separate times or blood losses for separate
 * procedures ("Laparotomy 1–2.5 h …; drain 0.5 h"), no single figure is shown.
 * Measured against hand labels written before this rule (tests/fixtures/setup-glance-labels.json, tests/setup-glance
 * .test.ts): the rule was written on the tune set only; the held-out set is scored, never tuned on.
 */
import type { CaseSetup } from "./caseSetups";
import { caseSetupIndex } from "./caseSetupIndex";
import { setupById } from "./setupEntries";

export interface SetupGlance {
  position?: string;
  duration?: string;
  bloodLoss?: string;
}

/** Words a position phrase may be made of; at least one must be a core position word. */
const POSITION_WORDS =
  /^(?:usually|modified|dorsal|low|left|right|full|shallow|slightly|tilted|or|and|\d+°|supine|prone|lateral|decubitus|lithotomy|sitting|reclining|semi-sitting|jackknife|kneeling|beach-chair)$/i;
const POSITION_CORE =
  /\b(?:supine|prone|lateral|decubitus|lithotomy|sitting|reclining|jackknife|kneeling|beach-chair)\b/i;

/** The position the Positioning text opens with, up to the first punctuation or a following qualifier. */
export function glancePosition(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const t = text.trim();
  const head = t
    .split(/[,;:.(±]| (?:with|in|on|for|after|then|under|to)\b/i)[0]
    .trim();
  if (!head || !POSITION_CORE.test(head)) return undefined;
  // "Supine, prone or lateral decubitus for the target", "Supine (anterior) or lateral decubitus (posterior)",
  // "Supine, or dorsal lithotomy if …": alternatives of equal standing, not one position.
  const rest = outsideParens(t.slice(head.length));
  if (
    /^\s*,\s*(?:or\s+)?(?:supine|prone|lateral|lithotomy|sitting)\b/i.test(
      rest,
    ) ||
    /^\s*,?\s*or\s+(?:\S+\s+){0,2}?(?:supine|prone|lateral|lithotomy|sitting|decubitus)\b/i.test(
      rest,
    )
  )
    return undefined;
  if (!head.split(/\s+/).every((w) => POSITION_WORDS.test(w))) return undefined;
  // D-90 (owner, GAS2-M12-1 option a): no position when the text names another one for another approach, stage,
  // procedure, variant or side, anywhere after the opening phrase, brackets included.
  return otherPositions(head, t.slice(head.length)) ? undefined : head;
}

/** Position classes a phrase names; lateral carries its side when it states one. */
function positionClasses(text: string): Set<string> {
  const out = new Set<string>();
  const x = text.toLowerCase();
  if (/\bsupine\b/.test(x)) out.add("supine");
  if (/\b(?:prone|jackknife|knee-chest)\b/.test(x)) out.add("prone");
  if (/\blithotomy\b/.test(x)) out.add("lithotomy");
  if (/\b(?:sitting|semisitting|semi-sitting|beach[- ]chair)\b/.test(x))
    out.add("sitting");
  if (/\breclining\b/.test(x)) out.add("reclining");
  // "lateral" as a position, not an anatomical word ("lateral knee", "lateral fluoroscopy", "lateral femoral …").
  for (const m of x.matchAll(
    /\b(?:(left|right) )?lateral(?= decubitus\b| for\b| with\b| on\b| position\b|\s*[;:,.)]|\s*$)/g,
  ))
    out.add(m[1] ? `lateral-${m[1]}` : "lateral");
  // "shallow right decubitus": decubitus without the word lateral.
  for (const m of x.matchAll(/\b(?:(left|right) )?decubitus\b/g))
    if (!/lateral $/.test(x.slice(0, m.index)))
      out.add(m[1] ? `lateral-${m[1]}` : "lateral");
  return out;
}

/**
 * True when the rest of the Positioning text names a position the opening phrase does not. Not counted (D-90): table
 * tilts, a raised side or chest roll (no position word), the position for a spinal or block, rolling over for an
 * urgent conversion, a brief sit-up, and the same position named again.
 */
function otherPositions(head: string, rest: string): boolean {
  const own = positionClasses(head);
  // "Supine or lithotomy": the opening phrase is itself a choice between positions ("Supine low lithotomy" is one).
  if (own.size > 1 && /\bor\b/i.test(head)) return true;
  const ownLateral = [...own].some((c) => c.startsWith("lateral"));
  const clauses = rest
    .split(/(?<=[.;])\s+|\(|\)/)
    .filter(
      (c) =>
        !/\b(?:spinal|epidural|block|induction|conversion|sat up)\b/i.test(c),
    );
  for (const c of clauses)
    for (const k of positionClasses(c)) {
      if (own.has(k)) continue;
      if (k === "lateral" && ownLateral) continue; // the same position without its side
      if (k.startsWith("lateral-") && own.has("lateral")) continue;
      return true;
    }
  return false;
}

const NUM = String.raw`\d+(?:\.\d+)?`;
const SPAN = String.raw`${NUM}(?:–${NUM})?`;
const UNIT = String.raw`(?:h|min|s)\b`;
/** "0.5–2 h", "About 2 h", "30 min–3 h", "30 s to 2 min", "total 2.5–3 h", "Under 1 h", "30 min or more". */
const TIME = new RegExp(
  String.raw`(?:(?:about|usually|total|under|up to|over) )?${SPAN} ?${UNIT}(?:(?:–| to )${SPAN} ?${UNIT})?(?: or (?:more|longer|less)\b)?`,
  "gi",
);

/** Text with every parenthesised part blanked (same length), so positions still line up. */
function outsideParens(s: string): string {
  let depth = 0,
    out = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    out += depth > 0 ? " " : ch;
    if (ch === ")") depth = Math.max(0, depth - 1);
  }
  return out;
}

/** A time that opens its clause (start, ". ", "; ", ": "), or follows "total". */
function clauseInitial(s: string, at: number, match: string): boolean {
  if (/^total /i.test(match)) return true;
  const before = s.slice(0, at);
  return before.trim() === "" || /[.;:]\s+$/.test(before);
}

interface TimeHit {
  value: string;
  at: number;
  end: number;
}

function clauseTimes(proc: string): TimeHit[] {
  const s = outsideParens(proc);
  const hits: TimeHit[] = [];
  for (const m of s.matchAll(TIME))
    if (clauseInitial(s, m.index, m[0]))
      hits.push({
        value: proc
          .slice(m.index, m.index + m[0].length)
          .replace(/^total /i, ""),
        at: m.index,
        end: m.index + m[0].length,
      });
  return hits;
}

/** The case's operating time, when the text gives one figure for the whole case. */
export function glanceDuration(proc: string | undefined): string | undefined {
  if (!proc) return undefined;
  // Held-out set 1 (run 145): "… Jaffe 12.5 (children): … 1.5–2 h; …" gave a child's time for an adult setup. A time
  // only from the setup's own text, before a section appended from another Jaffe chapter.
  proc = ownText(proc);
  const hits = clauseTimes(proc);
  if (!hits.length) return undefined;
  // "1–1.5 h per tibia", "about 1 h each": a time split by procedure is no single figure. So is a second time in
  // the same clause ("1–6 h anterior, 3–6 h posterior", "3–6 h, plus 3–4 h for the flap").
  const bare = outsideParens(proc);
  if (
    hits.some((h) => {
      if (/^\s*(?:per|for|each)\b/i.test(proc.slice(h.end))) return true;
      const clause = bare.slice(h.end).split(/[.;]/)[0];
      TIME.lastIndex = 0;
      return TIME.test(clause);
    })
  )
    return undefined;
  const values = [...new Set(hits.map((h) => h.value.toLowerCase()))];
  return values.length === 1 ? hits[0].value : undefined;
}

/** The setup's own text: everything before a part appended from another Jaffe chapter ("Jaffe 11.1: …"). */
function ownText(proc: string): string {
  return proc.split(/\bJaffe \d+\.\d+\b[^:.;]*:/)[0];
}

/** "blood loss 50–100 mL", "minimal blood loss", "no blood loss"; the value only. */
export function glanceBloodLoss(proc: string | undefined): string | undefined {
  if (!proc) return undefined;
  proc = ownText(proc);
  const s = outsideParens(proc);
  const values: string[] = [];
  let split = false;
  // Value after the words: a number or a qualifier, up to the clause's end or a parenthesis.
  for (const m of s.matchAll(
    /\bblood loss ((?:usually |about |under |up to )*(?:\d(?:[^;,.]|\.\d)*?|minimal(?: to moderate)?|moderate|minor|substantial|massive))(?=\s*(?:[;,]|\.(?!\d))|\s{2,}|\s*$)/gi,
  )) {
    const before = s.slice(0, m.index);
    // The clause must belong to the whole case: it opens the sentence or clause, or follows the case's own time.
    const clause = before.split(/[.;]\s+/).pop() ?? "";
    // "Cross-clamp 30–90 min, total 2.5–3 h, blood loss moderate": the part just before is the case's time.
    const ownTime =
      clause.trim() === "" ||
      (() => {
        const t = (clause.replace(/,\s*$/, "").split(/,\s+/).pop() ?? "")
          .replace(/^total /i, "")
          .trim();
        TIME.lastIndex = 0;
        const hit = TIME.exec(t);
        return !!hit && hit.index === 0 && hit[0].length === t.length;
      })();
    if (!ownTime) {
      split = true;
      continue;
    }
    // "100–300 mL (Salter), 200–600 mL (Steel)": more figures follow, split by procedure.
    const after = s.slice(m.index + m[0].length);
    // "250–500 mL (stage I) to over 500–1000 mL (advanced)" likewise.
    if (/^\s*(?:,|to\b)\s*(?:over\s+)?\d/.test(after)) split = true;
    values.push(proc.slice(m.index + 11, m.index + m[0].length).trim());
  }
  for (const m of s.matchAll(/(?:^|[.;,]\s+)(minimal|no) blood loss\b/gi))
    values.push(m[1].toLowerCase() === "no" ? "none" : m[1]);
  // "1–2 h; about 25 mL blood loss": the value before the words.
  for (const m of s.matchAll(
    /(?:^|[.;]\s+|h,\s+)((?:about |under )?\d+(?:\.\d+)?(?:–\d+(?:\.\d+)?)? ?mL) blood loss\b/gi,
  ))
    values.push(m[1]);
  if (split || !values.length) return undefined;
  const distinct = [...new Set(values.map((v) => v.toLowerCase()))];
  return distinct.length === 1 ? values[0] : undefined;
}

export function setupGlance(
  s: Pick<CaseSetup, "procedure" | "positioning">,
): SetupGlance {
  const g: SetupGlance = {};
  const position = glancePosition(s.positioning);
  const duration = glanceDuration(s.procedure);
  const bloodLoss = glanceBloodLoss(s.procedure);
  if (position) g.position = position;
  if (duration) g.duration = duration;
  if (bloodLoss) g.bloodLoss = bloodLoss;
  return g;
}

/**
 * What the page shows. A field is shown only when it reaches 95% precision on a blind held-out set for its current
 * rule and convention. Position (D-90, GAS2-M12-1 option a: one position for the whole operation, none when another
 * approach, stage or side uses another): blind set 4, 23/23 right, recall 23/27. Duration (16/17) and blood loss
 * (14/15) missed on blind set 3 and stay off. tests/setup-glance.test.ts; ledger M-12.
 */
export const SHOWN: readonly (keyof SetupGlance)[] = ["position"];

/** The chips for one setup id, in reading order ("Supine", then "minimal" + "blood loss"); none for other pages. */
export function setupGlanceChips(
  id: string,
): { value: string; basis?: string; field: keyof SetupGlance }[] {
  // B-40: only a setup page loads the setup text (setupById); other pages never reach it.
  if (!caseSetupIndex.some((x) => x.id === id)) return [];
  const s = setupById(id);
  if (!s) return [];
  const g = setupGlance(s);
  const out: { value: string; basis?: string; field: keyof SetupGlance }[] = [];
  if (SHOWN.includes("position") && g.position)
    out.push({ value: g.position, field: "position" });
  if (SHOWN.includes("duration") && g.duration)
    out.push({ value: g.duration, field: "duration" });
  if (SHOWN.includes("bloodLoss") && g.bloodLoss)
    out.push(
      g.bloodLoss === "none"
        ? { value: "No", basis: "blood loss", field: "bloodLoss" }
        : { value: g.bloodLoss, basis: "blood loss", field: "bloodLoss" },
    );
  return out;
}
