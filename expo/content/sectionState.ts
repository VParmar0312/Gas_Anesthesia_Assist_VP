/**
 * S-008 (03 §5 rule 2): a Quick-view section's open or closed state is remembered per page type, not per page. Open
 * "Volume" on one block page and every block page opens on Volume; close "Before the case" on one setup and the other
 * 457 setups keep it closed. Keyed by section title, which is content (never the resident's text), so nothing private
 * is kept. The first section is not here: it always opens (rule 1).
 */
import type { Entry } from "./catalog";

export type SectionState = Record<string, Record<string, boolean>>;

/** Block pages are topics in the catalog but a page type of their own in 03 §5. */
export function pageType(entry: Pick<Entry, "id" | "kind">): string {
  return entry.id.startsWith("block-") ? "block" : entry.kind;
}

export function sectionOpen(
  state: SectionState,
  type: string,
  title: string,
  index: number,
): boolean {
  if (index === 0) return true;
  return state[type]?.[title] ?? false;
}

export function setSectionOpen(
  state: SectionState,
  type: string,
  title: string,
  open: boolean,
): SectionState {
  const kept = { ...(state[type] ?? {}) };
  // Closed is the default, so closing forgets the title and the record stays as small as what was opened.
  if (open) kept[title] = true;
  else delete kept[title];
  const next = { ...state, [type]: kept };
  if (!Object.keys(kept).length) delete next[type];
  return next;
}

/** Store guard: a handful of page types, section titles of content length, booleans only. */
export function isSectionState(v: unknown): v is SectionState {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const types = Object.entries(v as Record<string, unknown>);
  return (
    types.length <= 12 &&
    types.every(
      ([type, titles]) =>
        type.length <= 20 &&
        !!titles &&
        typeof titles === "object" &&
        !Array.isArray(titles) &&
        Object.keys(titles).length <= 200 &&
        Object.entries(titles as Record<string, unknown>).every(
          ([title, open]) =>
            title.length > 0 &&
            title.length <= 120 &&
            typeof open === "boolean",
        ),
    )
  );
}
