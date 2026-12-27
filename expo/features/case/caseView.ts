/** S-004. Stages are views of one case. Switching stages cannot change the draft or log it. */
import { provenanceOf } from "../../components/flow/model";
import {
  atDepth,
  checklistProgress,
  groupBySection,
  hasCheckbox,
  lineText,
  plannedAnesthesia,
  type Depth,
} from "../../content/caseSections";
import { caseTools } from "../../content/caseTools";
import { caseItemTools } from "../../content/itemTools";
import { caseHeader, owed, type GasCase } from "../../content/caseWorkspace";

export type Stage = "prep" | "room" | "log";
export function caseView(
  c: GasCase,
  {
    stage,
    depth = "full",
    profile,
    sent = false,
    filed = false,
  }: { stage: Stage; depth?: Depth; profile: { acgme: boolean }; sent?: boolean; filed?: boolean },
) {
  const questions = owed(c);
  const finish = !!c.loggedAt && !c.filedAt && !sent && questions.length > 0;
  const header = caseHeader(c);
  // Keep original indices across section ordering, filtering and view changes.
  const { shown, rest } = atDepth(
    c.checklist.map((it, k) => ({
      ...it,
      k,
      provenance: provenanceOf({
        ...it,
        suggested: !!it.suggested && !it.done,
      }),
      tools: it.tools?.slice(0, 2) ?? [],
    })),
    depth,
  );
  const sections = groupBySection(shown, plannedAnesthesia(c)).map((g) => ({
    ...g,
    items: g.items.map((i) => ({ ...i, text: lineText(i) })),
  }));
  // Hide completed actions only. Retain the total and the progress in the header.
  const groups =
    stage === "room"
      ? sections
          .map((g) => ({
            ...g,
            items: g.items.filter((i) => !i.done || !hasCheckbox(i)),
          }))
          .filter((g) => g.items.length)
      : sections;
  return {
    header,
    stage,
    depth,
    groups,
    rest,
    tools: caseTools(c),
    /** S-004 (spec 05 §5 (b)): chips on the to-do items a tool serves, by item index (`k`). */
    itemTools: caseItemTools(c),
    progress: checklistProgress(c.checklist, plannedAnesthesia(c)),
    /** C2.7: that count by section, for the case's FlowBar: the whole checklist, whatever the stage or the depth shows. */
    segments: groupBySection(c.checklist, plannedAnesthesia(c))
      .filter((g) => g.total)
      .map(({ section, done, total }) => ({ section, done, total })),
    owedLine: profile.acgme && questions.length ? questions.join(", ") : "",
    /**
     * U2.7: one footer action at every stage. A logged case opens the case log instead, so it is never logged twice.
     * S-381: one that still owes answers, and is not on ACGME, opens its log sheet to answer them (`finish`).
     */
    action: finish
      ? `Finish the log (${questions.length} to answer)`
      : c.loggedAt
        ? "Open the case log"
        : "Case done · log it",
    finish,
    /** C2.7: read back from ACGME (D-13), not only sent: its tubes show what was ticked, with no float. */
    filed,
  };
}
export type CaseView = ReturnType<typeof caseView>;

/**
 * U2.7: the case page's preparation line. The count has its own noun: it counts open preparation lines, never the board
 * questions the line may name above it ("Before logging: ASA, Age band", then "4 prep steps left").
 */
export function prepLeftLine(left: number): string {
  if (!left) return "Preparation complete";
  return `${left} prep ${left === 1 ? "step" : "steps"} left`;
}
