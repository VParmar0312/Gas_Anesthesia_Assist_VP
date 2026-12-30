/**
 * Flowline (ops/v3/fable/04-DESIGN-SYSTEM.md §2.1, §5): the words, roles and spoken labels of the flow components,
 * kept apart from the views so each rule has a test (tests/flow-model.test.ts).
 */
import type { Role } from "../../constants/theme";
import { inSentence } from "../../content/acgme/caseModel";

/** Where a to-do item or a field value came from. Always shown as icon + word; the colour only repeats it. */
export type Provenance = "note" | "library" | "evidence" | "suggested" | "you" | "attending";
export const provenance: Record<Provenance, { role: Role; word: string; spoken: string }> = {
  note: { role: "neutral", word: "Your note", spoken: "From your note" },
  library: { role: "action", word: "Gas", spoken: "From the Gas library" },
  evidence: { role: "info", word: "Evidence", spoken: "From published evidence" },
  suggested: { role: "suggested", word: "Suggested", spoken: "Suggested, not yet accepted" },
  you: { role: "neutral", word: "You", spoken: "Added by you" },
  attending: { role: "neutral", word: "Attending", spoken: "Your attending's preference" },
};
export const provenanceNames = Object.keys(provenance) as Provenance[];

/** A case item's origin (content/caseWorkspace.ts ItemOrigin) as a provenance; a suggestion wins until accepted. */
export function provenanceOf(item: {
  from: string;
  suggested?: boolean;
  evidence?: unknown;
  edited?: boolean;
}): Provenance {
  if (item.suggested) return "suggested";
  // S-052: rewritten by the resident, so the words are theirs whatever the item first came from.
  if (item.edited) return "you";
  if (item.from === "plan") return "note";
  if (item.from === "attending") return "attending";
  if (item.from === "mine") return "you";
  if (item.from === "evidence" || item.evidence) return "evidence";
  return "library";
}

/** "Gas · Jaffe 6e" when a short source name is known; the word alone otherwise. */
export function provenanceText(p: Provenance, detail?: string): string {
  const d = detail?.trim();
  return d && (p === "library" || p === "evidence") ? `${provenance[p].word} · ${d}` : provenance[p].word;
}

export const fraction = (done: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(done / total, 1)) : 0;

export type CaseStage = "planned" | "preparing" | "room" | "toFinish" | "ready" | "filed";

/**
 * C2.7 (T-C2.7, craft program §3.1 item 1): what a flow tube shows. `f`: how far it is filled. `bead`: the float, wherever
 * there is something to count, 0 of n included, and never on a filed case, which is past counting. `whole`: drawn in the
 * success ink, for a filed case and for a count that is done with nothing still owed.
 */
export function tubeState(done: number, total: number, { filed = false, owed = false } = {}) {
  const f = filed ? 1 : fraction(done, total);
  return { f, bead: total > 0 && !filed, whole: filed || (f === 1 && !owed) };
}

/** C2.7: the one section of a FlowBar that holds the float: the first not whole, and the last once all are. */
export function floatSection(segments: readonly { done: number; total: number }[]): number {
  const at = segments.findIndex((g) => g.done < g.total);
  return at < 0 ? segments.length - 1 : at;
}

/** One spoken label for a section header: "Drugs, 3 of 7 done". */
export function sectionLabel(title: string, done: number, total: number, know = 0): string {
  if (!total) return know ? `${title}, ${know} to know` : title;
  return done >= total ? `${title}, all ${total} done` : `${title}, ${done} of ${total} done`;
}

/**
 * C3.4 (S-888, 25): the same header's name on the web: the count as it is drawn, "Drugs, 3/7 done", so that the name holds the
 * words that show (WCAG 2.5.3, what a voice control is told). The iPhone keeps "3 of 7", which VoiceOver reads as words.
 */
export const sectionLabelDrawn = (title: string, done: number, total: number, know = 0): string =>
  total ? `${title}, ${done}/${total} done` : sectionLabel(title, done, total, know);

/**
 * A one-line spoken summary of a case: title, when, progress, what it needs. No identifier is ever passed in. Not the
 * card's accessible name (S-043: CaseCard is named by its visible text, WCAG 2.5.3); kept for summaries spoken away
 * from the card.
 */
export function caseCardLabel(c: {
  title: string;
  when?: string;
  done: number;
  total: number;
  owed?: readonly string[];
  next?: string;
}): string {
  const parts = [c.title];
  if (c.when) parts.push(c.when);
  if (c.total) parts.push(`${c.done} of ${c.total} done`);
  if (c.owed?.length) parts.push(`needs ${inSentence(c.owed).join(", ")}`);
  else if (c.next) parts.push(`next: ${c.next}`);
  return parts.join(", ");
}

/** The one caution line on a card: at most two owed fields named (`all`: every one, S-377), the rest counted. */
export function owedLine(owed: readonly string[], all = false): string | undefined {
  if (!owed.length) return undefined;
  const most = all ? owed.length : 2;
  const shown = inSentence(owed.slice(0, most)).join(", ");
  return owed.length > most ? `Needs: ${shown} +${owed.length - most}` : `Needs: ${shown}`;
}

/** 04 §7: a to-do line is at most 14 words; longer text is a deep dive, not a line. */
export const MAX_ITEM_WORDS = 14;
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * Y-11c: swipe on a row. A drag is a swipe only when it is clearly sideways (more than 12 px, and at least twice as far
 * across as down) toward a side that has an action; anything else stays a scroll or a tap. A swipe runs its action only
 * when released at least SWIPE_THRESHOLD px across, so a short drag springs back and does nothing.
 */
export const SWIPE_THRESHOLD = 72;
export type SwipeSides = { left: boolean; right: boolean };
export function wantsSwipe(dx: number, dy: number, has: SwipeSides): boolean {
  if (Math.abs(dx) <= 12 || Math.abs(dx) < 2 * Math.abs(dy)) return false;
  return dx > 0 ? has.right : has.left;
}
export function swipeResult(dx: number, has: SwipeSides): "left" | "right" | null {
  if (dx >= SWIPE_THRESHOLD && has.right) return "right";
  if (dx <= -SWIPE_THRESHOLD && has.left) return "left";
  return null;
}

/**
 * S-039 (D-76): what a tap on a question's answer does. "toggle" is the answer row itself: a single-answer question
 * answers at once; a multi-answer question adds or removes the value and waits for Done. "only" is the visible
 * "Only this" button beside each answer of a multi-answer question: it answers with that one value at once, whatever
 * was picked before, so one technique takes one tap and several still take one tap each plus Done.
 * `answer` is set when the card should hand its values to the caller.
 */
export function chooseAnswer(
  q: { multi: boolean },
  picked: readonly string[],
  value: string,
  how: "toggle" | "only",
): { picked: string[]; answer?: string[] } {
  if (!q.multi || how === "only") return { picked: [value], answer: [value] };
  return { picked: picked.includes(value) ? picked.filter((x) => x !== value) : [...picked, value] };
}

/** The spoken name of "Only this": the visible words first (WCAG 2.5.3), then the answer and the question. */
export const onlyThisLabel = (question: string, value: string) => `Only this: ${value}, ${question}`;
