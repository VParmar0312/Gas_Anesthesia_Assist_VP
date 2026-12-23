import type { Store, StoreView } from "./store";
import type { PlannedCase } from "../content/acgme/board";
import { readyToLog } from "../content/acgme/board";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { cleanPrivateFields, staffNames } from "../content/acgme/quickLog";
import {
  addChecklist,
  deriveStatus,
  fromPlanned,
  type GasCase,
} from "../content/caseWorkspace";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";

type Board = Store<PlannedCase[]>;
type Workspace = StoreView<GasCase[]>;
type Log = StoreView<AcgmeCase[]>;

export function boardGroups(planned: PlannedCase[], today: string) {
  const open = planned.filter((p) => !p.loggedAt);
  return {
    current: open.filter((p) => p.draft.date >= today),
    earlier: open
      .filter((p) => p.draft.date < today)
      .sort((a, b) => b.draft.date.localeCompare(a.draft.date)),
  };
}

export function prepareBoardCase(p: PlannedCase, now: Date) {
  let c = fromPlanned(p, now);
  const label = p.draft.procedure ?? "";
  for (const match of checklistsForLabel(label, 2, p.draft.ageBand)) {
    const list = checklistFor(match.setupId);
    if (list) c = addChecklist(c, list, match.title, now, label).case;
  }
  return { ...c, status: deriveStatus(c) };
}

function currentItem(rows: PlannedCase[], id: string) {
  const matches = rows.filter((p) => p.draft.caseId === id);
  if (matches.length !== 1 || matches[0].loggedAt)
    throw new Error(
      "This board entry changed. Check the board and case log before continuing.",
    );
  return matches[0];
}

// Lock board before workspace or log. Write the destination first. The board
// writer backs up its previous payload before clearing the source. A retry
// after an interrupted cleanup must keep the resident's new Plan edits.
export async function moveToPlan(
  board: Board,
  workspace: Workspace,
  log: Log,
  id: string,
  now: Date,
) {
  const destination = "case-" + id;
  await board.updateAfter(async (rows) => {
    const item = currentItem(rows, id);
    await workspace.updateAfter(async (cases) => {
      const existing = cases.find(
        (c) => c.id === destination || c.draft.caseId === id,
      );
      if (existing) {
        if (
          existing.id !== destination ||
          existing.draft.caseId !== id ||
          existing.history[0]?.input !== "board" ||
          existing.draft.date !== item.draft.date ||
          existing.draft.procedure !== item.draft.procedure
        )
          throw new Error(
            "This label is already in Plan. Check the saved case first.",
          );
        return cases;
      }
      await log.load();
      if (
        log.snapshot().error ||
        log.snapshot().data.some((c) => c.caseId === id)
      )
        throw new Error(
          "Check the case log before moving this entry. Gas could not verify a new label.",
        );
      return [prepareBoardCase(item, now), ...cases];
    });
    return rows.filter((p) => p !== item);
  });
  return destination;
}

/** A prior move or pending field write must win over a stale button tap. */
export async function logFromBoard(
  board: Board,
  workspace: Workspace,
  log: Log,
  ids: string[],
  now: Date,
  today: string,
) {
  await board.updateAfter(async (rows) => {
    const items = ids.map((id) => currentItem(rows, id));
    await workspace.load();
    const plans = workspace.snapshot();
    if (plans.error || plans.data.some((c) => ids.includes(c.draft.caseId)))
      throw new Error("Check Plan first. This entry may have moved.");
    if (
      items.some(
        (p) => p.draft.date > today || !readyToLog([p], p.draft.date).length,
      )
    )
      throw new Error("Review the date and missing details before logging.");
    await log.update((cases) => {
      const have = new Map(cases.map((c) => [c.caseId, c]));
      const added: AcgmeCase[] = [];
      for (const p of items) {
        const draft = { ...p.draft };
        delete draft.reconcile;
        const clean = cleanPrivateFields(draft, staffNames(cases, draft)).case;
        const previous = have.get(clean.caseId);
        if (previous) {
          if (JSON.stringify(previous) !== JSON.stringify(clean))
            throw new Error(
              "A different case has this label. Check the log before continuing.",
            );
          continue;
        }
        added.push(clean);
        have.set(clean.caseId, clean);
      }
      return [...cases, ...added];
    });
    return rows.map((p) =>
      items.includes(p) ? { ...p, loggedAt: now.toISOString() } : p,
    );
  });
}
