/**
 * S-047 (packet 029 §2): versions of the resident's own checklists.
 *
 * 1. Gas setup updates as a diff. A list copied from a setup keeps the setup's texts and hash (`base`). When Gas's setup
 *    differs from that base, the list shows what Gas added and removed; the resident takes each line or keeps their
 *    own. Nothing reaches the resident's list until they tap; Gas's own setup content is only read, never changed (D-44).
 * 2. Versions per attending or site. A list can have versions (`versionOf`) tagged with an attending or a site; a case
 *    picks the version that matches its attending, else its site, else the list itself.
 * 3. Save as mine from a case: the case's checklist as a new list, or as a new version of the list it came from.
 *
 * Typed text (tags, titles) passes the on-device de-identifier; staff names the resident already uses are kept (D-07).
 * Pure functions only; the store is `myChecklistStore` in services/data.ts.
 */
import { sameName, type Pair } from "./acgme/spelling";
import type { CaseChecklist } from "./caseChecklists";
import type { GasCase } from "./caseWorkspace";
import {
  contentHash,
  MAX_ITEMS,
  MAX_TEXT,
  MyChecklist,
  MyPhase,
  snapshotOf,
  SourceSnapshot,
} from "./myChecklists";
import { cleanText, type Taken } from "./planCheck";
import { type Finding, findIdentifiers } from "../utils/deidentify";

// ---------------------------------------------------------------- 1. Gas setup updates

export interface SetupChange {
  kind: "added" | "removed";
  /** Gas's phase for the line (the current setup's for an added line, the copied setup's for a removed one). */
  phase: string;
  text: string;
  /** For a removed line: whether the resident's list still holds that exact text. */
  inList: boolean;
}

const texts = (s: { phases: { items: string[] }[] }) =>
  new Set(s.phases.flatMap((p) => p.items));
const listTexts = (l: MyChecklist) =>
  new Set(l.phases.flatMap((p) => p.items.map((i) => i.text)));

/** Whether Gas's setup has changed since the list was copied (false when the list has no recorded source). */
export function setupChanged(
  l: MyChecklist,
  current: CaseChecklist | undefined,
): boolean {
  return !!l.base && !!current && snapshotOf(current).hash !== l.base.hash;
}

/**
 * The lines Gas added to and removed from its setup since the list was copied, in Gas's order (removed lines first,
 * then added lines). A rewritten line shows as one removed and one added. Empty when nothing changed.
 */
export function setupChanges(
  l: MyChecklist,
  current: CaseChecklist | undefined,
): SetupChange[] {
  if (!l.base || !current || !setupChanged(l, current)) return [];
  const now = snapshotOf(current);
  const was = texts(l.base);
  const is = texts(now);
  const mine = listTexts(l);
  const removed = l.base.phases.flatMap((p) =>
    p.items
      .filter((t) => !is.has(t))
      .map((text) => ({
        kind: "removed" as const,
        phase: p.phase,
        text,
        inList: mine.has(text),
      })),
  );
  const added = now.phases.flatMap((p) =>
    p.items
      .filter((t) => !was.has(t))
      .map((text) => ({
        kind: "added" as const,
        phase: p.phase,
        text,
        inList: mine.has(text),
      })),
  );
  return [...removed, ...added];
}

/** The base with one change recorded as seen, so it is not offered again; the hash follows the texts. */
function settle(
  base: SourceSnapshot,
  ch: SetupChange,
  current: CaseChecklist,
): SourceSnapshot {
  let phases: { phase: string; items: string[] }[];
  if (ch.kind === "removed") {
    phases = base.phases.map((p) => ({
      ...p,
      items: p.items.filter((t) => t !== ch.text),
    }));
  } else {
    // Put the line where Gas has it: after the line before it in Gas's phase, if the base has that line.
    const gas = current.phases.find((p) => p.phase === ch.phase);
    const at = gas ? gas.items.findIndex((i) => i.text === ch.text) : -1;
    const before = at > 0 ? gas!.items[at - 1].text : undefined;
    phases = base.phases.some((p) => p.phase === ch.phase)
      ? base.phases.map((p) => {
          if (p.phase !== ch.phase) return p;
          const k = before ? p.items.indexOf(before) : -1;
          const items = [...p.items];
          items.splice(k >= 0 ? k + 1 : before ? items.length : 0, 0, ch.text);
          return { ...p, items };
        })
      : [...base.phases, { phase: ch.phase, items: [ch.text] }];
  }
  // Once the base holds exactly Gas's current texts, it takes Gas's order and hash: the list is up to date.
  const now = snapshotOf(current);
  const same =
    JSON.stringify([...texts({ phases })].sort()) ===
    JSON.stringify([...texts(now)].sort());
  return same ? now : { hash: contentHash(phases), phases };
}

/**
 * Take one change: an added line goes into the resident's list (in the phase of that name, after the line Gas has
 * before it when the resident has that line too, else at the end of the phase); a removed line comes out of the list
 * if the list still has that exact text. The resident's other lines and ticks are untouched.
 */
export function takeChange(
  l: MyChecklist,
  ch: SetupChange,
  current: CaseChecklist,
  now: Date,
): MyChecklist {
  if (!l.base) return l;
  let phases: MyPhase[] = l.phases;
  if (ch.kind === "removed") {
    phases = l.phases
      .map((p) => ({ ...p, items: p.items.filter((i) => i.text !== ch.text) }))
      .filter((p, k) => p.items.length > 0 || l.phases[k].items.length === 0);
  } else if (
    !listTexts(l).has(ch.text) &&
    l.phases.reduce((n, p) => n + p.items.length, 0) < MAX_ITEMS
  ) {
    const gas = current.phases.find((p) => p.phase === ch.phase);
    const at = gas ? gas.items.findIndex((i) => i.text === ch.text) : -1;
    const before = at > 0 ? gas!.items[at - 1].text : undefined;
    const item = { text: ch.text, done: false };
    phases = l.phases.some((p) => p.phase === ch.phase)
      ? l.phases.map((p) => {
          if (p.phase !== ch.phase) return p;
          const k = before ? p.items.findIndex((i) => i.text === before) : -1;
          const items = [...p.items];
          // First in Gas's phase: first in the resident's; else after Gas's line before it, else at the end.
          items.splice(k >= 0 ? k + 1 : at === 0 ? 0 : items.length, 0, item);
          return { ...p, items };
        })
      : [...l.phases, { phase: ch.phase, items: [item] }];
  }
  return {
    ...l,
    phases,
    base: settle(l.base, ch, current),
    updatedAt: now.toISOString(),
  };
}

/** Keep the resident's list as it is for one change; the change is not offered again. */
export function keepMine(
  l: MyChecklist,
  ch: SetupChange,
  current: CaseChecklist,
  now: Date,
): MyChecklist {
  if (!l.base) return l;
  return {
    ...l,
    base: settle(l.base, ch, current),
    updatedAt: now.toISOString(),
  };
}

/** Keep the resident's list as it is for every change at once. */
export function keepAllMine(
  l: MyChecklist,
  current: CaseChecklist,
  now: Date,
): MyChecklist {
  if (!l.base) return l;
  return { ...l, base: snapshotOf(current), updatedAt: now.toISOString() };
}

// ---------------------------------------------------------------- 2. Versions per attending or site

/**
 * A tag with identifiers taken out (not replaced by a marker: a tag is a short label). The attending field holds a
 * staff name by design, as the case's attending does, so there a titled name ("Dr Quill") is kept; an untitled or
 * patient-titled name ("Ms. Quill"), record numbers, dates and phone numbers are still removed (D-07).
 */
function cleanTag(s: string, keep: string[], staff = false) {
  const t = s.trim().slice(0, 60);
  const titled = (f: Finding) =>
    /^(?:dr|doctor)\b\.?/i.test(t.slice(f.start, f.end)) ||
    /\b(?:dr|doctor)\.?\s*$/i.test(t.slice(Math.max(0, f.start - 8), f.start));
  const findings = findIdentifiers(t, keep).filter(
    (f) => !(staff && f.type === "NAME" && titled(f)),
  );
  let text = t;
  for (const f of [...findings].reverse())
    text = text.slice(0, f.start) + text.slice(f.end);
  return { text: text.replace(/\s+/g, " ").trim(), findings };
}
const norm = (s?: string) => (s ?? "").trim().toLowerCase();

/** The list a version belongs to (a list that is not a version is its own root). */
export function rootOf(lists: MyChecklist[], l: MyChecklist): MyChecklist {
  return (l.versionOf && lists.find((x) => x.id === l.versionOf)) || l;
}

/** A list and its versions, the list first. */
export function family(lists: MyChecklist[], l: MyChecklist): MyChecklist[] {
  const root = rootOf(lists, l);
  return [root, ...lists.filter((x) => x.versionOf === root.id)];
}

/** "Dr A · Main OR", or "" for a list with no tags. */
export const tagLine = (l: { attending?: string; site?: string }) =>
  [l.attending, l.site].filter((x) => x?.trim()).join(" · ");

/**
 * S-514: a list's name while Gas is locked. A version is named after its attending or site, so it says only that it is
 * a version, and which; the resident's own name for a list stays.
 */
export function lockedTitle(lists: MyChecklist[], l: MyChecklist): string {
  const version = (x: MyChecklist) => !!x.versionOf || !!tagLine(x);
  if (!version(l)) return l.title;
  const name = (x: MyChecklist) => {
    const root = rootOf(lists, x);
    return version(root) ? "Checklist" : root.title;
  };
  const same = lists.filter((x) => version(x) && name(x) === name(l));
  // Counted from the oldest (new ones go first), so a version keeps its number when another is made. A deleted one is
  // in no list any more: no number.
  const n = same.includes(l) ? same.length - same.indexOf(l) : 0;
  return `${name(l)} (version${same.length > 1 && n ? ` ${n}` : ""})`;
}

/** Lists to offer on a case: one per family (versions are reached through their list). */
export const roots = (lists: MyChecklist[]) =>
  lists.filter((l) => !l.versionOf || !lists.some((x) => x.id === l.versionOf));

/**
 * The version of a list that suits a case: one tagged with the case's attending (and its site, if both match), else
 * one tagged with its site and no other attending, else the list itself. Says why, for the case page.
 */
export function pickVersion(
  lists: MyChecklist[],
  l: MyChecklist,
  c: { attending: string; site: string },
  pairs: readonly Pair[] = [],
): { list: MyChecklist; why: "attending" | "site" | "default" } {
  const all = family(lists, l);
  const a = norm(c.attending);
  const s = norm(c.site);
  // S-359: the case's own spelling first, then the paired one.
  const tagged = (field: "attending" | "site", name: string) =>
    all
      .filter((x) => x[field] && name && sameName(pairs, field, x[field], name))
      .sort((x, y) => Number(norm(y[field]) === name) - Number(norm(x[field]) === name));
  const byAttending = tagged("attending", a);
  const atSite = tagged("site", s);
  const both = byAttending.find((x) => atSite.includes(x));
  if (both || byAttending[0])
    return { list: both ?? byAttending[0], why: "attending" };
  const bySite = atSite.find((x) => !norm(x.attending));
  if (bySite) return { list: bySite, why: "site" };
  return { list: all[0], why: "default" };
}

/**
 * A new version of a list for an attending and/or a site: a copy without ticks, linked to the list's root, titled
 * "<list> · <tag>". Tags are de-identified; staff names the resident already uses (`keep`) stay (D-07). At least one
 * tag must remain after cleaning, else nothing is made.
 */
export function newVersion(
  lists: MyChecklist[],
  l: MyChecklist,
  tag: { attending?: string; site?: string },
  keep: string[],
  id: string,
  now: Date,
  phases: MyPhase[] = l.phases,
): { list: MyChecklist | null; removed: Taken[] } {
  const a = cleanTag(tag.attending ?? "", keep, true);
  const s = cleanTag(tag.site ?? "", keep);
  const removed = [...a.findings, ...s.findings];
  if (!a.text && !s.text) return { list: null, removed };
  const root = rootOf(lists, l);
  const t = { attending: a.text || undefined, site: s.text || undefined };
  return {
    list: {
      id,
      title: `${root.title} · ${tagLine(t)}`.slice(0, 120),
      ...(root.from ? { from: root.from } : {}),
      ...(root.base ? { base: root.base } : {}),
      versionOf: root.id,
      ...(t.attending ? { attending: t.attending } : {}),
      ...(t.site ? { site: t.site } : {}),
      phases: phases.map((p) => ({
        phase: p.phase,
        items: p.items.map((i) => ({ text: i.text, done: false })),
      })),
      updatedAt: now.toISOString(),
    },
    removed,
  };
}

/** Change a list's attending and site tags (empty clears one). The text is de-identified first. */
export function setTags(
  l: MyChecklist,
  tag: { attending: string; site: string },
  keep: string[],
  now: Date,
): { list: MyChecklist; removed: Taken[] } {
  const a = cleanTag(tag.attending, keep, true);
  const s = cleanTag(tag.site, keep);
  const next: MyChecklist = { ...l, updatedAt: now.toISOString() };
  delete next.attending;
  delete next.site;
  if (a.text) next.attending = a.text;
  if (s.text) next.site = s.text;
  return { list: next, removed: [...a.findings, ...s.findings] };
}

// ---------------------------------------------------------------- 3. Save as mine from a case

/** The list ids (`my:<id>`) the case's items came from, in the order they first appear. */
export function caseListIds(c: GasCase): string[] {
  const ids: string[] = [];
  for (const i of c.checklist)
    if (i.source?.startsWith("my:")) {
      const id = i.source.slice(3);
      if (!ids.includes(id)) ids.push(id);
    }
  return ids;
}

/**
 * The case's checklist as phases of an owned list, ticks dropped. Suggestions not yet accepted are left out (D-51).
 * Text that is not Gas's own setup text passes the de-identifier again (D-07); staff names in `keep` stay.
 */
export function phasesFromCase(
  c: GasCase,
  keep: string[],
): { phases: MyPhase[]; removed: Taken[] } {
  const removed: Taken[] = [];
  const phases: MyPhase[] = [];
  let n = 0;
  for (const i of c.checklist) {
    if (i.suggested || n >= MAX_ITEMS) continue;
    let text = i.text.trim().slice(0, MAX_TEXT);
    if (i.from !== "setup" || i.edited) {
      const r = cleanText(text, keep);
      removed.push(...r.taken);
      text = r.text;
    }
    if (!text) continue;
    const name = i.phase.trim() || "Checklist";
    let p = phases.find((x) => x.phase === name);
    if (!p) phases.push((p = { phase: name, items: [] }));
    if (p.items.some((x) => x.text === text)) continue;
    p.items.push({ text, done: false });
    n++;
  }
  return { phases, removed };
}

/**
 * "Save as mine": the case's checklist as a new list. A case with exactly one setup remembers it, with that setup's
 * current content as the base, so a later Gas update shows as a diff.
 */
export function saveCaseAsList(
  c: GasCase,
  title: string,
  keep: string[],
  id: string,
  now: Date,
  checklistFor: (setupId: string) => CaseChecklist | undefined,
): { list: MyChecklist | null; removed: Taken[] } {
  const { phases, removed } = phasesFromCase(c, keep);
  const t = cleanText(
    (title.trim() || c.draft.procedure?.trim() || "Case checklist").slice(
      0,
      120,
    ),
    keep,
  );
  removed.push(...t.taken);
  if (!phases.length) return { list: null, removed };
  const setup =
    c.setupIds.length === 1 ? checklistFor(c.setupIds[0]) : undefined;
  return {
    list: {
      id,
      title: t.text.slice(0, 120) || "Case checklist",
      ...(setup ? { from: setup.setupId, base: snapshotOf(setup) } : {}),
      phases,
      updatedAt: now.toISOString(),
    },
    removed,
  };
}

/**
 * "Save as mine" as a new version of the list the case's items came from, tagged with the case's attending and site
 * (or the tags given). Null when the case used none of the resident's lists or no tag is left.
 */
export function saveCaseAsVersion(
  lists: MyChecklist[],
  c: GasCase,
  tag: { attending?: string; site?: string },
  keep: string[],
  id: string,
  now: Date,
): { list: MyChecklist | null; removed: Taken[] } {
  const from = caseListIds(c)
    .map((x) => lists.find((l) => l.id === x))
    .find(Boolean);
  if (!from) return { list: null, removed: [] };
  const { phases, removed } = phasesFromCase(c, keep);
  if (!phases.length) return { list: null, removed };
  const r = newVersion(lists, from, tag, keep, id, now, phases);
  return { list: r.list, removed: [...removed, ...r.removed] };
}
