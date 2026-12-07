/**
 * W-02: the case record (ops/design/CASE-WORKSPACE.md §3). One on-device record per case that every input enriches:
 * the procedure and its setup checklists, the attending, non-identifying patient facts, the de-identified plan text,
 * the merged checklist, the ACGME draft, its status, and a history of which input added what.
 *
 * Pure functions only; the store is `workspaceStore` in services/data.ts. Text that reaches a case has already passed the
 * on-device de-identifier (D-07); this module never sees raw pasted or spoken text.
 */
import { AcgmeCase, caseProblems } from "./acgme/caseModel";
import { isAcgmeCases } from "./acgme/quickLog";
import { parseBoardLine, planFromLines, PlannedCase } from "./acgme/board";
import { CaseChecklist } from "./caseChecklists";

export type CaseStatus = "planned" | "prepared" | "done" | "ready" | "filed";
export type InputKind =
  | "name"
  | "attending"
  | "board"
  | "plan"
  | "dictation"
  | "checklist"
  | "template"
  | "manual";
export type ItemOrigin = "setup" | "attending" | "plan" | "mine";

export interface CaseItem {
  text: string;
  done: boolean;
  /** Where the item came from, so the screen can colour it and "what this added" can be undone. */
  from: ItemOrigin;
  /** The phase it belongs to (checklist phase or a resident's heading). */
  phase: string;
  /** Setup id or source label when the item came from a checklist. */
  source?: string;
}

export interface CaseEvent {
  at: string;
  input: InputKind;
  /** Short, de-identified description: "+30 items from Cesarean section", "attending set". */
  added: string;
}

export interface GasCase {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Matched setups (content/caseSetups.ts ids). */
  setupIds: string[];
  /** The ACGME draft this case will be logged as; its caseId is the random label (ACGME-RULES §5). */
  draft: AcgmeCase;
  /** De-identified plan text, if any was pasted or dictated. */
  planText?: string;
  checklist: CaseItem[];
  status: CaseStatus;
  /** Set when the draft has been saved to the case log (acgmeCaseStore) and when it was filed after read-back. */
  loggedAt?: string;
  filedAt?: string;
  history: CaseEvent[];
}

const iso = (d: Date) => d.toISOString();

export function newCase(
  id: string,
  draft: AcgmeCase,
  input: InputKind,
  added: string,
  now: Date,
): GasCase {
  return {
    id,
    createdAt: iso(now),
    updatedAt: iso(now),
    setupIds: [],
    draft,
    checklist: [],
    status: "planned",
    history: [{ at: iso(now), input, added }],
  };
}

/** W-02 migration: a planned case on tonight's board becomes a case record with the same draft and caseId. */
export function fromPlanned(p: PlannedCase, now: Date): GasCase {
  const c = newCase(
    `case-${p.draft.caseId}`,
    p.draft,
    "board",
    "from tonight's board",
    now,
  );
  if (p.loggedAt) {
    c.loggedAt = p.loggedAt;
    c.status = "done";
  }
  return c;
}

/** Cases not yet migrated from the board, keyed by the draft's caseId, so a second run adds nothing twice. */
export function migratePlanned(
  planned: PlannedCase[],
  cases: GasCase[],
  now: Date,
): GasCase[] {
  const have = new Set(cases.map((c) => c.draft.caseId));
  return planned
    .filter((p) => !have.has(p.draft.caseId))
    .map((p) => fromPlanned(p, now));
}

/**
 * Adds a setup checklist to the case. Items already on the case (same text) are not added again; the resident's ticks
 * and their own items are untouched. Returns the case and how many items were added.
 */
export function addChecklist(
  c: GasCase,
  list: CaseChecklist,
  label: string,
  now: Date,
): { case: GasCase; added: number } {
  const have = new Set(c.checklist.map((i) => i.text));
  const items: CaseItem[] = list.phases.flatMap((p) =>
    p.items
      .filter((i) => !have.has(i.text))
      .map((i) => ({
        text: i.text,
        done: false,
        from: "setup" as const,
        phase: p.phase,
        source: list.setupId,
      })),
  );
  if (!items.length) return { case: c, added: 0 };
  return {
    case: {
      ...c,
      setupIds: c.setupIds.includes(list.setupId)
        ? c.setupIds
        : [...c.setupIds, list.setupId],
      checklist: [...c.checklist, ...items],
      updatedAt: iso(now),
      history: [
        ...c.history,
        {
          at: iso(now),
          input: "checklist",
          added: `+${items.length} items from ${label}`,
        },
      ],
    },
    added: items.length,
  };
}

/** Undo one input's items (W-04): removes unticked items from that source; ticked ones stay (the resident acted on them). */
export function removeSource(c: GasCase, source: string, now: Date): GasCase {
  const checklist = c.checklist.filter((i) => i.source !== source || i.done);
  return {
    ...c,
    setupIds: c.setupIds.filter((s) => s !== source),
    checklist,
    updatedAt: iso(now),
    history: [
      ...c.history,
      { at: iso(now), input: "manual", added: `removed items from ${source}` },
    ],
  };
}

export function toggleCaseItem(c: GasCase, index: number, now: Date): GasCase {
  return {
    ...c,
    checklist: c.checklist.map((i, k) =>
      k === index ? { ...i, done: !i.done } : i,
    ),
    updatedAt: iso(now),
  };
}

/**
 * What the case is now, derived so the screen never shows a stale status: filed after read-back; done once logged
 * (ready when nothing is owed); prepared when it has a checklist; otherwise planned.
 */
export function deriveStatus(c: GasCase): CaseStatus {
  if (c.filedAt) return "filed";
  if (c.loggedAt) return caseProblems(c.draft).length ? "done" : "ready";
  if (c.checklist.length) return "prepared";
  return "planned";
}

/** Capnolog's "To finish": what the ACGME draft still needs, in words. */
export function owed(c: GasCase): string[] {
  return caseProblems(c.draft);
}

export function isGasCases(v: unknown): v is GasCase[] {
  return (
    Array.isArray(v) &&
    v.every(
      (c) =>
        c &&
        typeof c.id === "string" &&
        typeof c.createdAt === "string" &&
        typeof c.updatedAt === "string" &&
        Array.isArray(c.setupIds) &&
        c.setupIds.every((s: unknown) => typeof s === "string") &&
        isAcgmeCases([c.draft]) &&
        (c.planText === undefined || typeof c.planText === "string") &&
        Array.isArray(c.checklist) &&
        c.checklist.every(
          (i: CaseItem) =>
            i &&
            typeof i.text === "string" &&
            typeof i.done === "boolean" &&
            typeof i.phase === "string" &&
            ["setup", "attending", "plan", "mine"].includes(i.from),
        ) &&
        ["planned", "prepared", "done", "ready", "filed"].includes(c.status) &&
        (c.loggedAt === undefined || typeof c.loggedAt === "string") &&
        (c.filedAt === undefined || typeof c.filedAt === "string") &&
        Array.isArray(c.history),
    )
  );
}

/**
 * W-03: start a case from one short input: a case name ("lap chole"), a board line ("0730 TKA spinal Dr. A") or text
 * that names an attending. The text is read with the board parser (names before the age and identifiers are dropped,
 * D-32b), and every setup it matches adds its checklist. Returns null when nothing usable remains.
 */
export function startFromText(
  text: string,
  date: string,
  defaults: { yearInProgram: 1 | 2 | 3 | 4; site: string },
  attendings: string[],
  id: string,
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
  setupTitle: (setupId: string) => string,
  matchSetups: (label: string) => string[],
): { case: GasCase; removed: number } | null {
  const line = parseBoardLine(text, attendings);
  if (!line) return null;
  const [planned] = planFromLines([line], date, defaults);
  let c = newCase(
    id,
    planned.draft,
    line.attending ? "attending" : "name",
    `started from "${line.label}"`,
    now,
  );
  for (const setupId of matchSetups(line.label)) {
    const list = checklistFor(setupId);
    if (list) c = addChecklist(c, list, setupTitle(setupId), now).case;
  }
  return {
    case: { ...c, status: deriveStatus(c) },
    removed: line.findings.length,
  };
}
