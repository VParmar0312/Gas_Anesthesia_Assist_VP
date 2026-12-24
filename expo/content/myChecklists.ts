/**
 * M-13, M-14: the resident's own checklists. A list is copied from a setup checklist (curated or built from Jaffe)
 * or imported from pasted text, then edited. All text passes the on-device de-identifier before it is kept (D-07);
 * a checklist is a plan for a kind of case, never a record of a patient.
 */
import { CaseChecklist } from "./caseChecklists";
import { cleanText, type Taken } from "./planCheck";
import { localDate } from "./serviceDay";

export interface MyItem {
  text: string;
  done: boolean;
}
export interface MyPhase {
  phase: string;
  items: MyItem[];
  /** S-046: the resident folded this phase away; remembered with the list. Absent in data saved before S-046. */
  collapsed?: boolean;
}
/**
 * S-047: Gas's setup checklist as it was when this list was copied (item texts by phase, and their hash), so a later
 * change to Gas's setup shows as a diff instead of reaching the resident's list unseen.
 */
export interface SourceSnapshot {
  hash: string;
  phases: { phase: string; items: string[] }[];
}
export interface MyChecklist {
  id: string;
  title: string;
  /** The setup it was copied from, if any. */
  from?: string;
  phases: MyPhase[];
  updatedAt: string;
  /** S-047: the setup's content at copy time. Absent in lists saved before S-047 and in lists not from a setup. */
  base?: SourceSnapshot;
  /** S-047: this list is a version of another list (that list's id), e.g. for one attending or one site. */
  versionOf?: string;
  /** S-047: the attending this list is for (a staff name, never a patient's). */
  attending?: string;
  /** S-047: the site this list is for ("Main OR"). */
  site?: string;
}

export const MAX_ITEMS = 200;
export const MAX_TEXT = 300;

const clean = (s: string): { text: string; findings: Taken[] } => {
  const r = cleanText(s.trim().slice(0, MAX_TEXT), []);
  return { text: r.text, findings: r.taken };
};

/** S-047: a short, stable hash (FNV-1a, 32-bit, hex) of a setup's item texts by phase. Not a security hash. */
export function contentHash(
  phases: { phase: string; items: string[] }[],
): string {
  const s = JSON.stringify(phases.map((p) => [p.phase, ...p.items]));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** S-047: a setup checklist's texts and hash, as kept with a copy. */
export function snapshotOf(c: CaseChecklist): SourceSnapshot {
  const phases = c.phases.map((p) => ({
    phase: p.phase,
    items: p.items.map((i) => i.text),
  }));
  return { hash: contentHash(phases), phases };
}

/**
 * A copy of a setup checklist. S-047: `source` is the whole setup the copy came from (for a copy in part, the part is
 * `c`); its content is kept as the list's `base` so later changes to Gas's setup can be shown as a diff.
 */
export function fromCaseChecklist(
  c: CaseChecklist,
  title: string,
  id: string,
  now: Date,
  source: CaseChecklist = c,
): MyChecklist {
  return {
    id,
    title: title.slice(0, 120),
    from: c.setupId,
    phases: c.phases.map((p) => ({
      phase: p.phase,
      items: p.items.map((i) => ({ text: i.text, done: false })),
    })),
    updatedAt: now.toISOString(),
    base: snapshotOf(source),
  };
}

/**
 * S-054 (owner, run 137: "copy a procedure checklist whole or in part"): the part of a setup's checklist the resident
 * ticked on the page, by the page's item keys (`phase|index`). Phases with nothing ticked are dropped; item text and
 * sources are kept as they are.
 */
export function partOfCaseChecklist(
  c: CaseChecklist,
  keys: string[],
): CaseChecklist {
  return {
    ...c,
    phases: c.phases
      .map((p) => ({
        ...p,
        items: p.items.filter((_, i) => keys.includes(`${p.phase}|${i}`)),
      }))
      .filter((p) => p.items.length > 0),
  };
}

/**
 * Pasted text → a checklist. One item per line; a line ending in ":" (or a Markdown heading) starts a phase; bullets,
 * numbers and checkbox marks are stripped. Returns what the de-identifier removed so the screen can say so.
 */
export function parseChecklistText(
  text: string,
  title: string,
  id: string,
  now: Date,
): { list: MyChecklist; removed: Taken[]; skipped: number } {
  const removed: Taken[] = [];
  const phases: MyPhase[] = [];
  let current: MyPhase | null = null;
  let count = 0;
  // D-83 quality pass: lines past MAX_ITEMS are counted so the screen can say they were not kept.
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    const heading =
      /^#{1,6}\s+(.+)$/.exec(line) ?? /^([^:]{1,60}):$/.exec(line);
    if (heading) {
      const h = clean(heading[1]);
      removed.push(...h.findings);
      // S-774: a heading that was no more than a room ("OR 7:") names nothing.
      current = { phase: h.text || "Checklist", items: [] };
      phases.push(current);
      continue;
    }
    line = line
      .replace(/^(?:[-*•▪◦]|\d+(?:\.(?!\d)|\))|\[[ xX]?\]|☐|☑|✓|✔)\s*/, "")
      .replace(/^(?:\[[ xX]?\]|☐|☑)\s*/, "");
    if (!line) continue;
    if (count >= MAX_ITEMS) {
      skipped++;
      continue;
    }
    const c = clean(line);
    removed.push(...c.findings);
    if (!c.text) continue;
    if (!current) {
      current = { phase: "Checklist", items: [] };
      phases.push(current);
    }
    current.items.push({ text: c.text, done: false });
    count++;
  }
  const t = clean(title || "Imported checklist");
  removed.push(...t.findings);
  return {
    list: {
      id,
      title: t.text.slice(0, 120) || "Imported checklist",
      phases: phases.filter((p) => p.items.length > 0),
      updatedAt: now.toISOString(),
    },
    removed,
    skipped,
  };
}

const touch = (l: MyChecklist, phases: MyPhase[], now: Date): MyChecklist => ({
  ...l,
  phases,
  updatedAt: now.toISOString(),
});

export function toggleItem(
  l: MyChecklist,
  p: number,
  i: number,
  now: Date,
): MyChecklist {
  return touch(
    l,
    l.phases.map((ph, pi) =>
      pi !== p
        ? ph
        : {
            ...ph,
            items: ph.items.map((it, ii) =>
              ii === i ? { ...it, done: !it.done } : it,
            ),
          },
    ),
    now,
  );
}

export function resetTicks(l: MyChecklist, now: Date): MyChecklist {
  return touch(
    l,
    l.phases.map((ph) => ({
      ...ph,
      items: ph.items.map((it) => ({ ...it, done: false })),
    })),
    now,
  );
}

export function addItem(
  l: MyChecklist,
  p: number,
  text: string,
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const c = clean(text);
  if (
    !c.text ||
    l.phases.reduce((n, ph) => n + ph.items.length, 0) >= MAX_ITEMS
  )
    return { list: l, removed: c.findings };
  const phases = l.phases.length
    ? l.phases
    : [{ phase: "Checklist", items: [] }];
  return {
    list: touch(
      l,
      phases.map((ph, pi) =>
        pi !== p
          ? ph
          : { ...ph, items: [...ph.items, { text: c.text, done: false }] },
      ),
      now,
    ),
    removed: c.findings,
  };
}

export function removeItem(
  l: MyChecklist,
  p: number,
  i: number,
  now: Date,
): MyChecklist {
  return touch(
    l,
    l.phases
      .map((ph, pi) =>
        pi !== p ? ph : { ...ph, items: ph.items.filter((_, ii) => ii !== i) },
      )
      // Only the phase that lost its last item goes; an empty phase the resident just added stays (S-046 review).
      .filter((ph, pi) => pi !== p || ph.items.length > 0),
    now,
  );
}

const optString = (x: unknown) => x === undefined || typeof x === "string";
function isSnapshot(b: unknown): b is SourceSnapshot {
  const s = b as SourceSnapshot;
  return (
    !!s &&
    typeof s.hash === "string" &&
    Array.isArray(s.phases) &&
    s.phases.every(
      (p) =>
        p &&
        typeof p.phase === "string" &&
        Array.isArray(p.items) &&
        p.items.every((i) => typeof i === "string"),
    )
  );
}

export function isMyChecklists(v: unknown): v is MyChecklist[] {
  return (
    Array.isArray(v) &&
    v.every(
      (l) =>
        l &&
        typeof l.id === "string" &&
        typeof l.title === "string" &&
        typeof l.updatedAt === "string" &&
        (l.from === undefined || typeof l.from === "string") &&
        (l.base === undefined || isSnapshot(l.base)) &&
        optString(l.versionOf) &&
        optString(l.attending) &&
        optString(l.site) &&
        Array.isArray(l.phases) &&
        l.phases.every(
          (p: MyPhase) =>
            p &&
            typeof p.phase === "string" &&
            (p.collapsed === undefined || typeof p.collapsed === "boolean") &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i && typeof i.text === "string" && typeof i.done === "boolean",
            ),
        ),
    )
  );
}

// S-046 (packet 029 §1): lists the resident owns. Every typed line passes the de-identifier, as import does (D-07).

export const itemCount = (l: MyChecklist) =>
  l.phases.reduce((n, ph) => n + ph.items.length, 0);

/** A new list from nothing: a name and, optionally, items typed one per line (a line ending in ":" starts a phase). */
export function newChecklist(
  title: string,
  text: string,
  id: string,
  now: Date,
): { list: MyChecklist; removed: Taken[]; skipped: number } {
  return parseChecklistText(text, title.trim() || "New checklist", id, now);
}

export function renameList(
  l: MyChecklist,
  title: string,
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const t = clean(title.slice(0, 120));
  if (!t.text) return { list: l, removed: t.findings };
  return {
    list: { ...l, title: t.text.slice(0, 120), updatedAt: now.toISOString() },
    removed: t.findings,
  };
}

/** Rewrite one item; an empty result leaves the list as it was. The tick is kept. */
export function editItem(
  l: MyChecklist,
  p: number,
  i: number,
  text: string,
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const c = clean(text);
  if (!c.text || !l.phases[p]?.items[i])
    return { list: l, removed: c.findings };
  return {
    list: touch(
      l,
      l.phases.map((ph, pi) =>
        pi !== p
          ? ph
          : {
              ...ph,
              items: ph.items.map((it, ii) =>
                ii === i ? { ...it, text: c.text } : it,
              ),
            },
      ),
      now,
    ),
    removed: c.findings,
  };
}

/** A new, empty phase at the end ("Before", "Induction", …). */
export function addPhase(
  l: MyChecklist,
  name: string,
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const c = clean(name.slice(0, 60));
  if (!c.text) return { list: l, removed: c.findings };
  return {
    list: touch(l, [...l.phases, { phase: c.text, items: [] }], now),
    removed: c.findings,
  };
}

/** D-83 quality pass: rename one phase; an empty result leaves the list as it was. */
export function renamePhase(
  l: MyChecklist,
  p: number,
  name: string,
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const c = clean(name.slice(0, 60));
  if (!c.text || !l.phases[p]) return { list: l, removed: c.findings };
  return {
    list: touch(
      l,
      l.phases.map((ph, pi) => (pi === p ? { ...ph, phase: c.text } : ph)),
      now,
    ),
    removed: c.findings,
  };
}

/** D-83 quality pass: delete one phase and its items (the screen offers Undo). */
export function removePhase(l: MyChecklist, p: number, now: Date): MyChecklist {
  if (!l.phases[p]) return l;
  return touch(
    l,
    l.phases.filter((_, pi) => pi !== p),
    now,
  );
}

/**
 * D-83 quality pass: Undo for an edit inside one list (Remove an item, Delete a phase, Untick everything). `before` is
 * the list as it was; `stamp` is the list's `updatedAt` right after the edit.
 */
export interface ListUndo {
  before: MyChecklist;
  stamp: string;
  what: string;
}

/** Run an edit and keep what Undo needs; an edit that changed nothing gives no Undo. */
export function withUndo(
  l: MyChecklist,
  f: (l: MyChecklist) => MyChecklist,
  what: string,
): { list: MyChecklist; undo: ListUndo | null } {
  const list = f(l);
  return {
    list,
    undo: list === l ? null : { before: l, stamp: list.updatedAt, what },
  };
}

/**
 * Put the list back as it was before the edit, only if nothing changed it since (its `updatedAt` is still the edit's);
 * otherwise the lists come back unchanged (same array), so a later edit is never thrown away.
 */
export function undoEdit(lists: MyChecklist[], u: ListUndo): MyChecklist[] {
  const at = lists.findIndex((l) => l.id === u.before.id);
  if (at < 0 || lists[at].updatedAt !== u.stamp) return lists;
  return lists.map((l, i) => (i === at ? u.before : l));
}

const swap = <T>(xs: T[], a: number, b: number): T[] => {
  const out = [...xs];
  [out[a], out[b]] = [out[b], out[a]];
  return out;
};

/** Move an item one place up (-1) or down (+1) within its phase; at either end the list is returned unchanged. */
export function moveItem(
  l: MyChecklist,
  p: number,
  i: number,
  dir: -1 | 1,
  now: Date,
): MyChecklist {
  const ph = l.phases[p];
  const j = i + dir;
  if (!ph || i < 0 || i >= ph.items.length || j < 0 || j >= ph.items.length)
    return l;
  return touch(
    l,
    l.phases.map((x, pi) =>
      pi !== p ? x : { ...x, items: swap(x.items, i, j) },
    ),
    now,
  );
}

/** Move a whole phase one place up (-1) or down (+1); at either end the list is returned unchanged. */
export function movePhase(
  l: MyChecklist,
  p: number,
  dir: -1 | 1,
  now: Date,
): MyChecklist {
  const j = p + dir;
  if (p < 0 || p >= l.phases.length || j < 0 || j >= l.phases.length) return l;
  return touch(l, swap(l.phases, p, j), now);
}

/** Fold or open one phase. View state only: the list's "updated" time does not change. */
export function setPhaseCollapsed(
  l: MyChecklist,
  p: number,
  collapsed: boolean,
): MyChecklist {
  return {
    ...l,
    phases: l.phases.map((ph, pi) => (pi === p ? { ...ph, collapsed } : ph)),
  };
}

export function setAllCollapsed(
  l: MyChecklist,
  collapsed: boolean,
): MyChecklist {
  return { ...l, phases: l.phases.map((ph) => ({ ...ph, collapsed })) };
}

/** A copy with a new id, "Copy of …" title and no ticks; the original is not changed. */
export function duplicateList(
  l: MyChecklist,
  id: string,
  now: Date,
): MyChecklist {
  return {
    ...l,
    id,
    title: `Copy of ${l.title}`.slice(0, 120),
    phases: l.phases.map((ph) => ({
      ...ph,
      items: ph.items.map((it) => ({ text: it.text, done: false })),
    })),
    updatedAt: now.toISOString(),
  };
}

export interface DeletedList {
  list: MyChecklist;
  index: number;
}

/** Delete one list; the returned entry lets Undo put it back where it was. */
export function deleteList(
  lists: MyChecklist[],
  id: string,
): { lists: MyChecklist[]; deleted: DeletedList | null } {
  const index = lists.findIndex((l) => l.id === id);
  if (index < 0) return { lists, deleted: null };
  return {
    lists: lists.filter((l) => l.id !== id),
    deleted: { list: lists[index], index },
  };
}

/** Undo: put a deleted list back at its old place (once; a list with that id already saved is left alone). */
export function restoreList(
  lists: MyChecklist[],
  d: DeletedList,
): MyChecklist[] {
  if (lists.some((l) => l.id === d.list.id)) return lists;
  const at = Math.max(0, Math.min(d.index, lists.length));
  return [...lists.slice(0, at), d.list, ...lists.slice(at)];
}

/**
 * "Last used on a case <date>" and how many cases used it: cases holding an item that came from this list
 * (`addMyChecklist` marks them `my:<id>`). The date is the case's date, else the local day the case was made.
 */
export function listUsage(
  id: string,
  cases: {
    createdAt: string;
    draft?: { date?: string };
    checklist: { source?: string }[];
  }[],
): { count: number; last?: string } {
  const source = `my:${id}`;
  const used = cases.filter((c) =>
    c.checklist.some((i) => i.source === source),
  );
  const dates = used
    // The phone's calendar day, not the UTC day: an evening case in the Americas is not shown as the next day.
    .map((c) => c.draft?.date || localDate(new Date(c.createdAt)))
    .sort();
  return { count: used.length, last: dates[dates.length - 1] };
}

/** "Last used on a case <date> · N cases", or that no case has used it yet. */
export const usageLine = (u: { count: number; last?: string }) =>
  u.count && u.last
    ? `Last used on a case ${u.last} · ${u.count} case${u.count === 1 ? "" : "s"}`
    : "Not used on a case yet";

/** D-83: "12 items" before any tick, "3 of 12 done" once ticked, "empty" for a list with no items. */
export const progressText = (done: number, n: number) =>
  !n
    ? "empty"
    : done
      ? `${done} of ${n} done`
      : `${n} item${n === 1 ? "" : "s"}`;
/** D-83: an import or new list past MAX_ITEMS says what was left out. */
export const skippedText = (skipped: number) =>
  skipped
    ? ` Only the first ${MAX_ITEMS} items were kept; ${skipped} more line${skipped === 1 ? " was" : "s were"} left out.`
    : "";
