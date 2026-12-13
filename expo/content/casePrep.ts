/**
 * E-30 (D-22): the preparation summary at the top of a case. One line per part of getting ready (the checklist, the
 * room, the attending's preferences, the questions from the plan, the risk-score answers still to ask, the calculators
 * the case can fill, what the ACGME log still needs), each marked done or not, from what is on the case now. Nothing
 * is added or guessed here; each line points at the section below it that does the work.
 */
import { checklistProgress } from "./caseSections";
import type { AttendingPrefs } from "./attendingPrefs";
import { prefsFor } from "./attendingPrefs";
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
  text: string;
  done: boolean;
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

export function casePrep(c: GasCase, prefs: AttendingPrefs[]): PrepLine[] {
  const out: PrepLine[] = [];
  // S-004: items to keep in mind have no checkbox and are not counted (content/caseSections.ts).
  const { done, total: n, next } = checklistProgress(c.checklist);
  out.push({
    id: "checklist",
    done: n > 0 && done === n,
    text: !n
      ? "Checklist: nothing yet. Add a plan, a checklist of yours or the room setup."
      : done === n
        ? `Checklist: all ${n} done.`
        : `Checklist: ${done} of ${n} done. Next: ${next!.text}`,
  });
  const room = c.checklist.filter((i) => i.source === ROOM_SOURCE);
  out.push({
    id: "room",
    done: room.length > 0,
    text: room.length
      ? `Room setup (MS MAIDS): on the checklist, ${room.filter((i) => i.done).length} of ${room.length} done.`
      : "Room setup (MS MAIDS): not added yet.",
  });
  const attending = c.draft.attending.trim();
  const theirs = attending ? prefsFor(prefs, attending) : undefined;
  if (theirs) {
    const added = c.checklist.some(
      (i) => i.source === `attending:${theirs.name.toLowerCase()}`,
    );
    out.push({
      id: "attending",
      done: added,
      text: added
        ? `${theirs.name}'s preferences: on the checklist.`
        : `${theirs.name}'s preferences: ${plural(theirs.items.length, "saved item")}, not added yet.`,
    });
  }
  const asks = c.asks ?? [];
  if (asks.length)
    out.push({
      id: "questions",
      done: false,
      text: `Questions from the plan: ${plural(asks.length, "to answer")}.`,
    });
  const scores = caseRiskScores(c);
  if (scores.length) {
    const open = scores.filter((s) => s.missing.length);
    out.push({
      id: "scores",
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
      done: true,
      text: `Calculators: ${plural(links.length, "opens", "open")} with the case's values, listed under Calculators for this case.`,
    });
  const missing = owed(c);
  out.push({
    id: "acgme",
    done: missing.length === 0,
    text: missing.length
      ? `ACGME log still needs: ${missing.join(", ")}.`
      : "ACGME log: every required field is set.",
  });
  return out;
}
