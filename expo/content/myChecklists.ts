/**
 * M-13, M-14: the resident's own checklists. A list is copied from a setup checklist (curated or built from Jaffe)
 * or imported from pasted text, then edited. All text passes the on-device de-identifier before it is kept (D-07);
 * a checklist is a plan for a kind of case, never a record of a patient.
 */
import { CaseChecklist } from "./caseChecklists";
import { deidentify, Finding } from "../utils/deidentify";

export interface MyItem {
  text: string;
  done: boolean;
}
export interface MyPhase {
  phase: string;
  items: MyItem[];
}
export interface MyChecklist {
  id: string;
  title: string;
  /** The setup it was copied from, if any. */
  from?: string;
  phases: MyPhase[];
  updatedAt: string;
}

export const MAX_ITEMS = 200;
export const MAX_TEXT = 300;

const clean = (s: string): { text: string; findings: Finding[] } => {
  const r = deidentify(s.trim().slice(0, MAX_TEXT));
  return { text: r.clean, findings: r.findings };
};

export function fromCaseChecklist(
  c: CaseChecklist,
  title: string,
  id: string,
  now: Date,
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
): { list: MyChecklist; removed: Finding[] } {
  const removed: Finding[] = [];
  const phases: MyPhase[] = [];
  let current: MyPhase | null = null;
  let count = 0;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    const heading =
      /^#{1,6}\s+(.+)$/.exec(line) ?? /^([^:]{1,60}):$/.exec(line);
    if (heading) {
      const h = clean(heading[1]);
      removed.push(...h.findings);
      current = { phase: h.text, items: [] };
      phases.push(current);
      continue;
    }
    line = line
      .replace(/^(?:[-*•▪◦]|\d+[.)]|\[[ xX]?\]|☐|☑|✓|✔)\s*/, "")
      .replace(/^(?:\[[ xX]?\]|☐|☑)\s*/, "");
    if (!line || count >= MAX_ITEMS) continue;
    const c = clean(line);
    removed.push(...c.findings);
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
      title: t.text.slice(0, 120),
      phases: phases.filter((p) => p.items.length > 0),
      updatedAt: now.toISOString(),
    },
    removed,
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
): { list: MyChecklist; removed: Finding[] } {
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
      .filter((ph) => ph.items.length > 0),
    now,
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
        Array.isArray(l.phases) &&
        l.phases.every(
          (p: MyPhase) =>
            p &&
            typeof p.phase === "string" &&
            Array.isArray(p.items) &&
            p.items.every(
              (i) =>
                i && typeof i.text === "string" && typeof i.done === "boolean",
            ),
        ),
    )
  );
}
