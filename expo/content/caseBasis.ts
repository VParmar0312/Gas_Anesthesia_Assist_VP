/**
 * E-14: why each item is on the case's to-do list, in words: what brought it in (the plan's procedure phrase, the case
 * name, the resident's own plan, an attending's saved preferences, the room setup) and the source behind it. REGULATORY
 * row "Paste-to-plan to-do list and MS MAIDS checklist": the list fits clinical decision support criterion 4 only if
 * each item shows the phrase that triggered it and its basis. The case page prints this above each run of items that
 * share it.
 */
import { sameName, type Pair } from "./acgme/spelling";
import { citeList, checklistFor } from "./caseChecklists";
import { caseSetupIndex } from "./caseSetupIndex";
import type { CaseItem, GasCase } from "./caseWorkspace";
import { ROOM_SOURCE } from "./caseRoom";
import { caseTypeRooms } from "./roomSetup";

const setupTitle = (id: string) =>
  (caseSetupIndex.find((s) => s.id === id)?.title ?? id).replace(
    /: case setup$/,
    "",
  );

/** The trigger recorded when this source joined the case (the latest one not undone). */
export function sourceTrigger(c: GasCase, source: string): string | undefined {
  for (let i = c.history.length - 1; i >= 0; i--) {
    const h = c.history[i];
    if (h.source === source && !h.undone) return h.trigger;
  }
  return undefined;
}

/** The sources a setup item names: its own (curated checklists cite per item), else the setup's. */
function setupItemSources(setupId: string, text: string): string[] {
  const list = checklistFor(setupId);
  const own = list?.phases
    .flatMap((p) => p.items)
    .find((i) => i.text === text)?.sources;
  if (own?.length) return own;
  return caseSetupIndex.find((s) => s.id === setupId)?.sources ?? [];
}

export function itemBasis(c: GasCase, it: CaseItem, pairs: readonly Pair[] = []): string {
  // S-052: an edited item is the resident's wording; where it first came from stays one tap away (S-051).
  if (it.edited)
    return `Edited by you · first from ${itemBasis(c, { ...it, edited: false }, pairs)}`;
  if (it.suggested)
    return "Suggested from your plan by the case builder; check it against your plan";
  if (it.from === "mine") return "Your own item";
  if (it.from === "plan") return "Your plan, in your words";
  if (it.from === "attending") {
    const name = it.source?.replace(/^attending:/, "") ?? "";
    // Show the attending as the case spells the name; the source keeps it in lower case.
    const shown =
      sameName(pairs, "attending", c.draft.attending, name)
        ? c.draft.attending.trim()
        : name;
    return `${shown || "The attending"}'s saved preferences`;
  }
  if (it.source === ROOM_SOURCE) {
    const room = caseTypeRooms.find((r) => it.text.endsWith(` · ${r.label}`));
    return room
      ? `Room setup for ${room.label.toLowerCase()} cases · ${citeList(room.sources)}`
      : "Room setup, every case (MS MAIDS)";
  }
  if (it.from === "setup" && it.source) {
    const trigger = sourceTrigger(c, it.source);
    const cites = citeList(setupItemSources(it.source, it.text));
    return `${trigger ? `From “${trigger}” → ` : ""}${setupTitle(it.source)} setup${cites ? ` · ${cites}` : ""}`;
  }
  return "Added to this case";
}

/**
 * S-051 (owner, run 137): why a run of items is here, with its citations one tap away instead of always on screen. The
 * short part (before " · ") stays visible; the ⓘ button shows the whole line, word for word (D-12: nothing removed).
 */
export function basisParts(basis: string): { short: string; more: string } {
  const i = basis.indexOf(" · ");
  return i < 0
    ? { short: basis, more: "" }
    : { short: basis.slice(0, i), more: basis.slice(i + 3) };
}
