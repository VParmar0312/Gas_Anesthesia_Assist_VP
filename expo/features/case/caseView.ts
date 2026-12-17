/** S-004. Stages are views of one case. Switching stages cannot change the draft or log it. */
import { provenanceOf } from "../../components/flow/model";
import {
  atDepth,
  checklistProgress,
  groupBySection,
  hasCheckbox,
  type Depth,
} from "../../content/caseSections";
import { caseTools } from "../../content/caseTools";
import { caseItemTools } from "../../content/itemTools";
import { owed, type GasCase } from "../../content/caseWorkspace";

export type Stage = "prep" | "room" | "log";
export function caseView(
  c: GasCase,
  {
    stage,
    depth = "full",
    profile,
  }: { stage: Stage; depth?: Depth; profile: { acgme: boolean } },
) {
  const questions = owed(c);
  const open = new Set(c.asks?.map((a) => a.field));
  const d = c.draft;
  const header = [
    ...(d.kind === "procedure"
      ? [
          d.anesthesia.join(" + "),
          !open.has("asa") && d.asa ? "ASA " + d.asa : "",
        ]
      : []),
    open.has("ageBand") ? "" : d.ageBand,
  ].filter(Boolean);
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
  const sections = groupBySection(shown);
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
    progress: checklistProgress(c.checklist),
    owedLine: profile.acgme && questions.length ? questions.join(", ") : "",
    action: c.loggedAt
      ? "Open the case log"
      : stage === "prep"
        ? "Start case"
        : "Case done · log it",
  };
}
export type CaseView = ReturnType<typeof caseView>;
