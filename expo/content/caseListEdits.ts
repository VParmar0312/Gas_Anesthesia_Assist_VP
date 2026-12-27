/**
 * S-048 (packet 029 §3): editing a checklist on the case. A line can be added, edited, removed or moved in place. For
 * lines that came from one of the resident's lists (`my:<id>`), the case remembers one choice per list: "Only this
 * case" (the default) or "Also update <list>". Ticks always belong to the case; ticking never changes a list (a list is
 * a template).
 *
 * Pure functions only. Typed text passes the on-device de-identifier before it reaches the case or a list (D-07).
 */
import {
  editCaseItem,
  removeCaseItem,
  type CaseItem,
  type GasCase,
} from "./caseWorkspace";
import { MAX_ITEMS, type MyChecklist, type MyPhase } from "./myChecklists";
import { cleanText, type Taken } from "./planCheck";

/** The id of the resident's list an item came from, if any. */
export const listIdOf = (i: CaseItem | undefined): string | undefined =>
  i?.source?.startsWith("my:") ? i.source.slice(3) : undefined;

export const ONLY_THIS_CASE = "Only this case";
export const alsoUpdateLabel = (title: string) => `Also update ${title}`;

/** Whether edits on this case also update the given list (the default is "Only this case"). */
export const updatesList = (c: GasCase, listId: string) =>
  (c.alsoUpdate ?? []).includes(listId);

/** The resident's answer for one list on this case; asked once per case and remembered on it. */
export function setAlsoUpdate(
  c: GasCase,
  listId: string,
  on: boolean,
  now: Date,
): GasCase {
  const rest = (c.alsoUpdate ?? []).filter((x) => x !== listId);
  const alsoUpdate = on ? [...rest, listId] : rest;
  const next: GasCase = { ...c, updatedAt: now.toISOString() };
  if (alsoUpdate.length) next.alsoUpdate = alsoUpdate;
  else delete next.alsoUpdate;
  return next;
}

/** The lists the case has lines from, in order, with their titles (lists no longer saved are left out). */
export function caseLists(
  c: GasCase,
  lists: MyChecklist[],
): { id: string; title: string }[] {
  const out: { id: string; title: string }[] = [];
  for (const i of c.checklist) {
    const id = listIdOf(i);
    const l = id ? lists.find((x) => x.id === id) : undefined;
    if (l && !out.some((x) => x.id === l.id))
      out.push({ id: l.id, title: l.title });
  }
  return out;
}

export type CaseEdit =
  | { kind: "edit"; index: number; text: string }
  | { kind: "remove"; index: number }
  /** A new line right after the item at `after`, in that item's phase and section. */
  | { kind: "add"; after: number; text: string }
  /** Swap the item at `index` with the item at `with` (its neighbour as drawn). */
  | { kind: "move"; index: number; with: number };

// ---------------------------------------------------------------- list side

/** Where a text sits in a list: the phase of that name first, then any phase. */
function find(
  l: MyChecklist,
  text: string,
  phase?: string,
): { p: number; i: number } | null {
  const order = l.phases
    .map((ph, p) => ({ ph, p }))
    .sort(
      (a, b) => Number(b.ph.phase === phase) - Number(a.ph.phase === phase),
    );
  for (const { ph, p } of order) {
    const i = ph.items.findIndex((x) => x.text === text);
    if (i >= 0) return { p, i };
  }
  return null;
}

const withPhases = (l: MyChecklist, phases: MyPhase[], now: Date) => ({
  ...l,
  phases,
  updatedAt: now.toISOString(),
});

/** The same edit made on the list: by text, since the case and the list hold the same words. Null when not found. */
function onList(
  l: MyChecklist,
  edit:
    | { kind: "edit"; from: string; to: string; phase: string }
    | { kind: "remove"; text: string; phase: string }
    | { kind: "add"; after: string; text: string; phase: string }
    | { kind: "move"; a: string; b: string; phase: string },
  now: Date,
): MyChecklist | null {
  if (edit.kind === "edit") {
    const at = find(l, edit.from, edit.phase);
    if (!at || find(l, edit.to)) return null;
    return withPhases(
      l,
      l.phases.map((ph, p) =>
        p !== at.p
          ? ph
          : {
              ...ph,
              items: ph.items.map((x, i) =>
                i === at.i ? { ...x, text: edit.to } : x,
              ),
            },
      ),
      now,
    );
  }
  if (edit.kind === "remove") {
    const at = find(l, edit.text, edit.phase);
    if (!at) return null;
    return withPhases(
      l,
      l.phases
        .map((ph, p) =>
          p !== at.p
            ? ph
            : { ...ph, items: ph.items.filter((_, i) => i !== at.i) },
        )
        .filter((ph, p) => p !== at.p || ph.items.length > 0),
      now,
    );
  }
  if (edit.kind === "add") {
    if (
      find(l, edit.text) ||
      l.phases.reduce((n, ph) => n + ph.items.length, 0) >= MAX_ITEMS
    )
      return null;
    const item = { text: edit.text, done: false };
    const at = find(l, edit.after, edit.phase);
    if (at)
      return withPhases(
        l,
        l.phases.map((ph, p) =>
          p !== at.p
            ? ph
            : {
                ...ph,
                items: [
                  ...ph.items.slice(0, at.i + 1),
                  item,
                  ...ph.items.slice(at.i + 1),
                ],
              },
        ),
        now,
      );
    const p = l.phases.findIndex((ph) => ph.phase === edit.phase);
    return withPhases(
      l,
      p >= 0
        ? l.phases.map((ph, k) =>
            k === p ? { ...ph, items: [...ph.items, item] } : ph,
          )
        : [...l.phases, { phase: edit.phase, items: [item] }],
      now,
    );
  }
  const a = find(l, edit.a, edit.phase);
  const b = find(l, edit.b, edit.phase);
  if (!a || !b || a.p !== b.p) return null;
  return withPhases(
    l,
    l.phases.map((ph, p) => {
      if (p !== a.p) return ph;
      const items = [...ph.items];
      [items[a.i], items[b.i]] = [items[b.i], items[a.i]];
      return { ...ph, items };
    }),
    now,
  );
}

// ---------------------------------------------------------------- case side

export interface CaseEditResult {
  case: GasCase;
  /** The resident's lists, with the one list changed when "Also update" applies (else the same array). */
  lists: MyChecklist[];
  /** The case changed. */
  changed: boolean;
  /** The title of the list that changed too, if any. */
  listUpdated?: string;
  /** The line came from a list set to "Also update", but the list no longer holds the same words. */
  listMissed?: string;
  removed: Taken[];
}

/**
 * One edit on the case, and the same edit on the list the line came from when the case is set to "Also update" that
 * list. With "Only this case" the lists are returned untouched (the same array).
 */
export function applyCaseEdit(
  c: GasCase,
  lists: MyChecklist[],
  edit: CaseEdit,
  keepNames: string[],
  now: Date,
): CaseEditResult {
  const same = (removed: Taken[] = []): CaseEditResult => ({
    case: c,
    lists,
    changed: false,
    removed,
  });
  let next: GasCase;
  let removed: Taken[] = [];
  let listId: string | undefined;
  let listOp: Parameters<typeof onList>[1] | undefined;
  if (edit.kind === "edit") {
    const it = c.checklist[edit.index];
    const r = editCaseItem(c, edit.index, edit.text, keepNames, now);
    if (!r.changed || !it) return same(r.removed);
    next = r.case;
    removed = r.removed;
    listId = listIdOf(it);
    listOp = {
      kind: "edit",
      from: it.text,
      to: next.checklist[edit.index].text,
      phase: it.phase,
    };
  } else if (edit.kind === "remove") {
    const it = c.checklist[edit.index];
    if (!it) return same();
    next = removeCaseItem(c, edit.index, now);
    listId = listIdOf(it);
    listOp = { kind: "remove", text: it.text, phase: it.phase };
  } else if (edit.kind === "add") {
    const at = c.checklist[edit.after];
    const r = cleanText(edit.text.trim().slice(0, 300), keepNames);
    const text = r.text;
    removed = r.taken;
    const key = text.toLowerCase();
    if (!at || !text || c.checklist.some((x) => x.text.toLowerCase() === key))
      return same(removed);
    // The new line belongs to the neighbour's list only when that list is being updated too.
    listId = listIdOf(at);
    if (listId && !updatesList(c, listId)) listId = undefined;
    const item: CaseItem = {
      text,
      done: false,
      from: "mine",
      phase: at.phase,
      source: listId ? at.source : "mine",
      ...(at.section ? { section: at.section } : {}),
      ...(at.kind ? { kind: at.kind } : {}),
    };
    next = {
      ...c,
      checklist: [
        ...c.checklist.slice(0, edit.after + 1),
        item,
        ...c.checklist.slice(edit.after + 1),
      ],
      updatedAt: now.toISOString(),
    };
    listOp = { kind: "add", after: at.text, text, phase: at.phase };
  } else {
    const a = c.checklist[edit.index];
    const b = c.checklist[edit.with];
    if (!a || !b || edit.index === edit.with) return same();
    const checklist = [...c.checklist];
    [checklist[edit.index], checklist[edit.with]] = [b, a];
    next = { ...c, checklist, updatedAt: now.toISOString() };
    // A list follows only when both lines are from it.
    listId = listIdOf(a) === listIdOf(b) ? listIdOf(a) : undefined;
    listOp = { kind: "move", a: a.text, b: b.text, phase: a.phase };
  }
  const base: CaseEditResult = { case: next, lists, changed: true, removed };
  if (!listId || !listOp || !updatesList(c, listId)) return base;
  const l = lists.find((x) => x.id === listId);
  if (!l) return base;
  const updated = onList(l, listOp, now);
  if (!updated) return { ...base, listMissed: l.title };
  return {
    ...base,
    lists: lists.map((x) => (x.id === l.id ? updated : x)),
    listUpdated: l.title,
  };
}

/** Where a line drawn before stands on the case as it is now; -1 when it is gone or has other words. */
export function lineNow(now: GasCase, line: CaseItem | undefined): number {
  const same = line ? now.checklist.indexOf(line) : -1;
  return same >= 0 ? same : now.checklist.findIndex((x) => x.text === line?.text && x.phase === line.phase);
}

/**
 * S-879: where the line at `at` of an earlier list, `was`, stands on the case now; -1 when it is gone, never another line.
 * A line given other words in its place is still that line: every other line stands where it did, and it has the same origin.
 */
export function lineFollowed(now: GasCase, was: CaseItem[], at: number): number {
  const line = was[at];
  const k = lineNow(now, line);
  const x = now.checklist[at];
  if (k >= 0 || !line || !x || now.checklist.length !== was.length) return k;
  const alone = was.every((y, i) => i === at || (y.text === now.checklist[i].text && y.phase === now.checklist[i].phase));
  return alone && x.from === line.from && x.source === line.source && x.phase === line.phase ? at : -1;
}

/**
 * Undo of a delete that also took the line out of a list: the line goes back after the one it followed in the list as it
 * `was`, and what the list was given since stays.
 */
export function lineBack(l: MyChecklist, was: MyChecklist, text: string, phase: string, now: Date): MyChecklist {
  const from = find(was, text, phase);
  if (!from || find(l, text)) return l;
  const { items, ...head } = was.phases[from.p];
  const p = l.phases.findIndex((ph) => ph.phase === head.phase);
  if (p < 0) return withPhases(l, [...l.phases.slice(0, from.p), { ...head, items: [items[from.i]] }, ...l.phases.slice(from.p)], now);
  const before = items.slice(0, from.i).map((x) => x.text);
  const at = l.phases[p].items.reduce((n, x, i) => (before.includes(x.text) ? i + 1 : n), 0);
  return withPhases(l, l.phases.map((ph, k) => (k === p ? { ...ph, items: [...ph.items.slice(0, at), items[from.i], ...ph.items.slice(at)] } : ph)), now);
}

/**
 * An edit aimed at a line of the case as it was drawn, made on the case as it is now: a line added, or a plan's lines that
 * came, while the last save was still running stay. A line gone since is not edited (`changed` is false); a new line then
 * goes last. `lists`: the resident's lists as they are now, for the same edit on the list the line came from.
 */
export function editOnto(now: GasCase, drawn: GasCase, edit: CaseEdit, keepNames: string[], at: Date, lists: MyChecklist[] = []): CaseEditResult {
  const here = (k: number) => lineNow(now, drawn.checklist[k]);
  /** After the lines added there since, so that they stay in the order they were typed. */
  const after = (k: number) => {
    const isNew = (x?: CaseItem) => !!x && !drawn.checklist.some((y) => y.text === x.text);
    let at = here(k) < 0 ? now.checklist.length - 1 : here(k);
    while (isNew(now.checklist[at + 1])) at++;
    return at;
  };
  const aimed: CaseEdit =
    edit.kind === "add"
      ? { ...edit, after: after(edit.after) }
      : edit.kind === "move"
        ? { ...edit, index: here(edit.index), with: here(edit.with) }
        : { ...edit, index: here(edit.index) };
  return applyCaseEdit(now, lists, aimed, keepNames, at);
}
