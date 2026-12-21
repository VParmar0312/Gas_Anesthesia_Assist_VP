/**
 * U4.5 (S-089): one crisis list of all 13 v1.0.0 protocols on /or/crisis. Seven have a 2.0 page (crisisEntries); the
 * other six open their v1.0.0 screen unchanged (D-12). Titles and subtitles come from the v1.0.0 content itself
 * (content/appstore/crisisProtocols.v1.ts), so nothing is retyped. Kept out of the catalog: content-hash.test.ts
 * hashes every catalog entry, and search is not changed here.
 */
import type { Href } from "expo-router";
import { crisisProtocols } from "./appstore/crisisProtocols.v1";
import { crisisEntries, type Entry } from "./catalog";

/** The v1.0.0 protocol ids that have a 2.0 page under another id; the rest keep their id or have no 2.0 page. */
export const v1CrisisTo2: Readonly<Record<string, string>> = {
  "malignant-hyperthermia": "mh",
  mtp: "hemorrhage",
  "cardiac-arrest-or": "arrest",
};

const has2 = (v1Id: string) => crisisEntries.some((e) => e.id === (v1CrisisTo2[v1Id] ?? v1Id));

/** The six v1.0.0 protocols with no 2.0 page, in their v1.0.0 order, drawn as crisis rows. */
export const v1OnlyCrisisEntries: Entry[] = crisisProtocols
  .filter((p) => !has2(p.id))
  .map((p) => ({
    id: p.id,
    kind: "crisis",
    title: p.title,
    summary: p.subtitle,
    aliases: [],
    sources: [],
    quick: [],
    learn: [],
    related: [],
  }));

/** Where a v1.0.0-only row opens: its own v1.0.0 screen. */
export const v1CrisisHref = (id: string): Href => ({
  pathname: "/appstore/crisis/[protocolId]",
  params: { protocolId: id },
});

/** True for an id that has only a v1.0.0 screen (the 2.0 protocol page sends it there). */
export const isV1OnlyCrisis = (id: string) => v1OnlyCrisisEntries.some((e) => e.id === id);
