/**
 * U4.2 (S-086): the OR tab's case picker as plain data for the shared case card (components/flow/CaseCard.tsx), so the
 * tab draws its other cases and today's logged cases as Today and the Log tab draw theirs. Pure functions over a case
 * and the words the tab already works out; no identifier, no clinical content made here.
 */
import type { CaseStage } from "../../components/flow/model";
import { dayWord } from "../../content/caseName";
import { checklistProgress, plannedAnesthesia } from "../../content/caseSections";
import type { GasCase } from "../../content/caseWorkspace";
import type { displayStatus } from "../../content/caseNow";
import { caseFacts, openCaseFacts } from "../today/todayView";

export interface OrCaseCard {
  title: string;
  when?: string;
  facts: string[];
  done: number;
  total: number;
  stage: CaseStage;
  owed: string[];
  next?: string;
}

/**
 * Another open case today or tomorrow (currentCase's `others`): when, facts and progress, by Today's rules
 * (features/today/todayView.ts), so a case reads the same on both tabs. Fix pass 2 (density): no next-step line here.
 * On the OR tab this card only switches cases, and the line added about 20 words above the fold on an iPhone SE; the
 * case's own page and Today still show it.
 */
export function otherCaseCard(c: GasCase, today: string, cases: GasCase[] = [c]): OrCaseCard {
  const { done, total } = checklistProgress(c.checklist, plannedAnesthesia(c));
  return {
    title: c.draft.procedure ?? "Case",
    when: dayWord(c.draft.date, today),
    facts: openCaseFacts(c, cases),
    done,
    total,
    stage: c.draft.date <= today ? "room" : done ? "preparing" : "planned",
    owed: [],
  };
}

/** S-442: the cases logged today in one line, the last one logged first (loggedToday). */
export function loggedLine([last, ...rest]: GasCase[], today: string): string {
  const day = last.draft.date === today ? "" : ` (${dayWord(last.draft.date, today).toLowerCase()})`;
  return `Logged today: ${last.draft.procedure ?? "1 case"}${day}${rest.length ? ` and ${rest.length} more` : ""}`;
}

/**
 * A case logged today and not yet filed (loggedToday). `owed` names what the case still owes ACGME; when it owes
 * something the card says so on its caution line and carries no status word. Otherwise `word` (statusWord, or "Logged"
 * for a personal log) leads the facts. A case changed since filing keeps the neutral rail (ADR-001: it never goes back
 * to filing), as a date not yet fileable does. It carries no checklist count.
 */
export function loggedCaseCard(
  c: GasCase,
  shown: ReturnType<typeof displayStatus>,
  word: string | undefined,
  owed: readonly string[],
): OrCaseCard {
  // Fix pass 4 (states): no checklist count on a logged case ("0/19" beside "Ready to file" read as work left); the Log
  // tab draws its logged cases the same way (features/log/LogLists.tsx, done 0 of 0).
  const done = 0;
  const total = 0;
  const facts = caseFacts(c.draft, c.asks);
  if (owed.length)
    return { title: c.draft.procedure ?? "Case", facts, done, total, stage: "toFinish", owed: [...owed] };
  const stage: CaseStage =
    shown === "filed" ? "filed" : (shown === "ready" && word === "Ready to file") || shown === "submitted" ? "ready" : "planned";
  return {
    title: c.draft.procedure ?? "Case",
    facts: [...(word ? [word] : []), ...facts].slice(0, 4),
    done,
    total,
    stage,
    owed: [],
  };
}
