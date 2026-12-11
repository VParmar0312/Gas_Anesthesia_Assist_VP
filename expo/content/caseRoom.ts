/**
 * E-18: the case's room setup as an MS MAIDS checklist (Machine, Suction, Monitors, Airway, IV, Drugs, Special). It joins
 * two lists Gas already has and adds no new clinical text: the general room preparation items (content/preparation.ts,
 * the Room preparation screen) and, for each case type whose setups are on this case, that type's room items restated
 * from its Jaffe chapter (content/roomSetup.ts, M-02). Added to the case like a setup checklist, so ticks, undo and the
 * case history work the same way.
 */
import type { CaseChecklist } from "./caseChecklists";
import type { GasCase } from "./caseWorkspace";
import { preparationItems } from "./preparation";
import { caseTypeRooms, type RoomGroup } from "./roomSetup";

export const ROOM_SOURCE = "room-msmaids";

export const MS_MAIDS = [
  "Machine",
  "Suction",
  "Monitors",
  "Airway",
  "IV",
  "Drugs",
  "Special",
] as const;
export type MsMaids = (typeof MS_MAIDS)[number];

/** The general items, by their own id. */
const GENERAL: Record<string, MsMaids> = {
  machine: "Machine",
  suction: "Suction",
  monitors: "Monitors",
  airway: "Airway",
  iv: "IV",
  drugs: "Drugs",
  special: "Special",
  emergency: "Special",
};

/** Case-type room groups: "Machine & monitors" items are monitoring lines and checks, "Airway & suction" airway kit. */
const TYPE_GROUP: Record<RoomGroup, MsMaids> = {
  "Machine & monitors": "Monitors",
  "Airway & suction": "Airway",
  "IV & fluids": "IV",
  Drugs: "Drugs",
  "Special equipment": "Special",
};

export const roomPhase = (letter: MsMaids) => `Room: ${letter}`;

/** The case types whose setups are on this case, in the order Gas lists them. */
export function caseRoomTypes(c: GasCase) {
  return caseTypeRooms.filter((r) =>
    r.setups.some((s) => c.setupIds.includes(s)),
  );
}

export function caseRoomChecklist(c: GasCase): CaseChecklist {
  const byLetter = new Map<MsMaids, { text: string; sources: string[] }[]>(
    MS_MAIDS.map((l) => [l, []]),
  );
  for (const i of preparationItems) {
    const l = GENERAL[i.id];
    if (l) byLetter.get(l)!.push({ text: i.label, sources: [] });
  }
  for (const room of caseRoomTypes(c))
    for (const i of room.items)
      byLetter.get(TYPE_GROUP[i.group])!.push({
        text: `${i.label} · ${room.label}`,
        sources: room.sources,
      });
  return {
    setupId: ROOM_SOURCE,
    curated: false,
    phases: MS_MAIDS.map((l) => ({
      phase: roomPhase(l),
      items: byLetter.get(l)!,
    })).filter((p) => p.items.length),
    differences: [],
  };
}
