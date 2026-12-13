import type { Store } from "./store";
import type { GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import { mostRecent, quickRepeat } from "../content/acgme/quickLog";
import { requiredReviews, readyToFile } from "../content/acgme/batch";

type Log = Store<AcgmeCase[]>;
type Workspace = Store<GasCase[]>;
type Receipts = Store<Record<string, FilingState>>;

/** A hold commits immediately. Check the source the resident actually saw
 * inside the log queue, before draftFromCase can strip review flags. */
export async function repeatOnHold(
  log: Log,
  workspace: Workspace,
  source: AcgmeCase,
  date: string,
) {
  let saved: AcgmeCase | undefined;
  await log.update((cases) => {
    const work = workspace.snapshot();
    if (
      mostRecent(cases) !== source ||
      !work.loaded ||
      work.error ||
      requiredReviews(work.data).has(source.caseId)
    )
      return cases;
    saved = quickRepeat(cases, date);
    return saved ? [...cases, saved] : cases;
  });
  return saved;
}

/** A receipt can outlive the original save when switching tabs. Recheck
 * both identity and filing status after earlier queued writes settle. */
export async function undoQuickSave(
  log: Log,
  workspace: Workspace,
  filing: Receipts,
  selected: AcgmeCase,
) {
  let removed = false;
  await log.update((cases) => {
    const work = workspace.snapshot();
    const states = filing.snapshot();
    if (
      !cases.includes(selected) ||
      !work.loaded ||
      work.error ||
      !states.loaded ||
      states.error ||
      !readyToFile([selected], states.data, requiredReviews(work.data)).length
    )
      return cases;
    removed = true;
    return cases.filter((c) => c !== selected);
  });
  return removed;
}
