/**
 * E-30 (D-22): the preparation summary at the top of a case. One line per part of getting ready (the checklist, the
 * room, the attending's preferences, the questions from the plan, the risk-score answers still to ask, the calculators
 * the case can fill, what the ACGME log still needs), each marked done or not, from what is on the case now. Nothing
 * is added or guessed here; each line points at the section below it that does the work.
 */
import type { Pair } from "./acgme/spelling";
import { checklistProgress, plannedAnesthesia } from "./caseSections";
import type { AttendingPrefs } from "./attendingPrefs";
import { prefsFor, prefsToAdd } from "./attendingPrefs";
import { caseRiskScores, caseToolExtras } from "./caseRisk";
import { ROOM_SOURCE } from "./caseRoom";
import { caseMeasures, caseToolLinks, type CaseToolLink } from "./caseSizing";
import { owed, type GasCase } from "./caseWorkspace";
import { toolDefinitions } from "./tools";

/**
 * W-06, E-16: calculators that take this case's weight, height, sex, creatinine, hemoglobin or hematocrit, with the
 * values filled in, and the plan's words they came from (one quote per phrase: "67 yo F" is dropped when
 * "67 yo F for lap chole" is also quoted).
 */
export function caseCalculatorLinks(c: GasCase): {
  links: CaseToolLink[];
  evidence: string[];
} {
  const m = caseMeasures(c);
  const extras = caseToolExtras(c);
  const links = caseToolLinks(m).map((l) => {
    const x = extras[l.toolId as keyof typeof extras];
    return x ? { ...l, params: { ...l.params, ...x.params } } : l;
  });
  for (const [id, x] of Object.entries(extras)) {
    const tool = toolDefinitions.find((t) => t.id === id);
    if (tool && x && !links.some((l) => l.toolId === id))
      links.push({ toolId: id, title: tool.title, params: x.params });
  }
  const evidence = [
    ...m.evidence,
    ...Object.values(extras).flatMap((x) => x.evidence),
  ].filter(
    (e, i, all) =>
      all.indexOf(e) === i && !all.some((o) => o !== e && o.includes(e)),
  );
  return { links, evidence };
}

export type PrepId =
  | "checklist"
  | "room"
  | "attending"
  | "questions"
  | "scores"
  | "calculators"
  | "acgme";

export interface PrepLine {
  id: PrepId;
  /** S-004: two or three words for the closed summary at the top of the case page. */
  label: string;
  text: string;
  done: boolean;
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export function casePrep(c: GasCase, prefs: AttendingPrefs[], pairs: readonly Pair[] = []): PrepLine[] {
  const out: PrepLine[] = [];
  // S-004: items to keep in mind have no checkbox and are not counted (content/caseSections.ts).
  const { done, total: n, ifNeeded, next } = checklistProgress(c.checklist, plannedAnesthesia(c));
  out.push({
    id: "checklist",
    label: "checklist",
    done: n > 0 && done === n,
    text: !n
      ? "Checklist: nothing yet. Add a plan, a checklist of yours or the room setup."
      : done === n
        ? // S-761: "all done" alone would hide a step such as "If not already intubated, ...".
          `Checklist: all ${n} done${ifNeeded ? `, ${ifNeeded} more if ${ifNeeded === 1 ? "it applies" : "they apply"}` : ""}.`
        : `Checklist: ${done} of ${n} done.${next ? ` Next: ${next.text}` : ""}`,
  });
  const room = c.checklist.filter((i) => i.source === ROOM_SOURCE);
  out.push({
    id: "room",
    label: "room setup",
    done: room.length > 0,
    text: room.length
      ? `Room setup (MS MAIDS): on the checklist, ${room.filter((i) => i.done).length} of ${room.length} done.`
      : "Room setup (MS MAIDS): not added yet.",
  });
  const attending = c.draft.attending.trim();
  const theirs = attending ? prefsFor(prefs, attending, pairs) : undefined;
  if (theirs) {
    const left = prefsToAdd(prefs, attending, c.checklist, pairs).flatMap((p) => p.items).length;
    out.push({
      id: "attending",
      label: `${theirs.name}'s preferences`,
      done: !left,
      text: left
        ? `${theirs.name}'s preferences: ${plural(left, "saved item")}, not added yet.`
        : `${theirs.name}'s preferences: on the checklist.`,
    });
  }
  const asks = c.asks ?? [];
  if (asks.length)
    out.push({
      id: "questions",
      label: "questions",
      done: false,
      text: `Questions from the plan: ${asks.length} to answer.`,
    });
  const scores = caseRiskScores(c);
  if (scores.length) {
    const open = scores.filter((s) => s.missing.length);
    out.push({
      id: "scores",
      label: "risk scores",
      done: open.length === 0,
      text: open.length
        ? `Risk scores: ${open.map((s) => `${s.title} (${plural(s.missing.length, "answer")} to ask)`).join(", ")}.`
        : `Risk scores: ${scores.map((s) => s.title).join(", ")}, every answer from the plan.`,
    });
  }
  const { links } = caseCalculatorLinks(c);
  if (links.length)
    out.push({
      id: "calculators",
      label: "calculators",
      done: true,
      text: `Calculators: ${plural(links.length, "opens", "open")} with the case's values, listed under Calculators for this case.`,
    });
  const missing = owed(c);
  out.push({
    id: "acgme",
    label: "ACGME log",
    done: missing.length === 0,
    text: missing.length
      ? `ACGME log still needs: ${missing.join(", ")}.`
      : "ACGME log: every required field is set.",
  });
  return out;
}

/** S-004: the one line the case page shows closed: what is still to do, by name. */
export function prepSummary(lines: PrepLine[]): string {
  const left = lines.filter((l) => !l.done).map((l) => l.label);
  return left.length ? `To do: ${left.join(", ")}` : "Everything here is done";
}
